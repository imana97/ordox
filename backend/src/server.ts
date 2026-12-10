// Load environment variables FIRST, before any other imports
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'node:fs';
import path from 'path';
import http from 'http';
import ParseServer from 'parse-server';
import ParseDashboard from 'parse-dashboard';
import Parse from 'parse/node';
import nodemailer from 'nodemailer';

// Import schema and config
import parseSchema from './config/parseServerSchema.json';
import plansConfig from './config/plans.json';
import modelsConfig from './config/models.json';
import { configureCouponClaims } from './cloud/utils/couponClaim';

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const masterKey = process.env.PARSE_MASTER_KEY;
const dashboardUser = process.env.PARSE_DASHBOARD_USER;
const dashboardPassword = process.env.PARSE_DASHBOARD_PASS;
const smtpEnabled = Boolean(process.env.SMTP_HOST);

if (!masterKey || masterKey.length < 32) {
  throw new Error('PARSE_MASTER_KEY must be an operator-generated secret of at least 32 characters');
}
if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required');
}
if (Boolean(dashboardUser) !== Boolean(dashboardPassword) || (dashboardPassword && dashboardPassword.length < 16)) {
  throw new Error('Set both PARSE_DASHBOARD_USER and PARSE_DASHBOARD_PASS (at least 16 characters), or leave both unset');
}
if (smtpEnabled && !process.env.SMTP_FROM) {
  throw new Error('SMTP_FROM is required when SMTP_HOST is configured');
}

// Health check (before other routes)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Parse Server Configuration
const parseServerConfig: any = {
  enableInsecureAuthAdapters: false,
  databaseURI: process.env.MONGODB_URI,
  // Reduce log verbosity - only errors and custom console.logs
  verbose: false,
  logLevel: process.env.PARSE_LOG_LEVEL || 'error',
  appId: process.env.PARSE_APP_ID || 'ordox',
  appName: process.env.PARSE_APP_NAME || 'Ordox',
  masterKey,
  javascriptKey: process.env.PARSE_JAVASCRIPT_KEY || 'javascript-key',
  serverURL: process.env.PARSE_SERVER_URL || `http://127.0.0.1:${PORT}/parse`,
  publicServerURL: process.env.PARSE_PUBLIC_SERVER_URL || process.env.PARSE_SERVER_URL || `http://127.0.0.1:${PORT}/parse`,
  // Use .ts in dev (ts-node), .js in production (compiled)
  cloud: path.join(__dirname, process.env.NODE_ENV === 'production' ? 'cloud/main.js' : 'cloud/main.ts'),
  
  // Schema enforcement
  schema: {
    definitions: parseSchema,
    strict: true,
    deleteExtraFields: true,
    recreateModifiedFields: true,
    lockSchemas: true
  },
  
  // LiveQuery for real-time updates (replaces Socket.IO)
  liveQuery: {
    classNames: ['App', 'AppScreen', 'AppDataStore', 'AppTheme', 'ChatMessage', 'AppLog', 'AgentUsageAggregate']
  },
  
  // S3 Files Adapter (uses AWS SDK default credential chain - env vars AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
  // Note: fileAcl set to 'none' for S3 buckets with ACLs disabled (AWS default since April 2023)
  filesAdapter: process.env.AWS_S3_BUCKET ? {
    module: '@parse/s3-files-adapter',
    options: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION || 'us-east-1',
      directAccess: false, // Parse proxies files - no public S3 bucket needed
      fileAcl: 'none', // Removes ACL parameter from uploads (required for S3 buckets with ACLs disabled)
    }
  } : undefined,
  
  // Authentication adapters
  auth: {
    google: {
      enabled: !!process.env.GOOGLE_CLIENT_ID,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }
  },
  
  // Email verification
  verifyUserEmails: smtpEnabled,
  emailVerifyTokenValidityDuration: 24 * 60 * 60, // 24 hours
  preventLoginWithUnverifiedEmail: false, // Allow login but remind to verify
  
  // Skip sending verification email for Google OAuth users (already verified by Google)
  sendUserEmailVerification: ({ user }: { user: InstanceType<typeof Parse.User> }) => {
    const authData = user.get('authData');
    if (authData?.google) {
      return false;
    }
    return true;
  },
  
  // Password policy
  passwordPolicy: {
    validatorPattern: /^.{8,}$/, // At least 8 characters
    validationError: 'Password must be at least 8 characters',
    resetTokenValidityDuration: 60 * 60, // 1 hour
  },
  
  // Email adapter (only if SMTP is configured)
  emailAdapter: smtpEnabled ? {
    module: 'parse-server-api-mail-adapter',
    options: {
      sender: process.env.SMTP_FROM,
      templates: {
        passwordResetEmail: {
          subjectPath: path.join(__dirname, 'templates/emails/password-reset-subject.txt'),
          textPath: path.join(__dirname, 'templates/emails/password-reset.txt'),
          htmlPath: path.join(__dirname, 'templates/emails/password-reset.html'),
        },
        verificationEmail: {
          subjectPath: path.join(__dirname, 'templates/emails/verify-email-subject.txt'),
          textPath: path.join(__dirname, 'templates/emails/verify-email.txt'),
          htmlPath: path.join(__dirname, 'templates/emails/verify-email.html'),
        },
        customEmail: {
          subjectPath: path.join(__dirname, 'templates/emails/custom-email-subject.txt'),
          textPath: path.join(__dirname, 'templates/emails/custom-email.txt'),
          htmlPath: path.join(__dirname, 'templates/emails/custom-email.html'),
        },
      },
      apiCallback: async ({ payload }: { payload: any }) => {
        // Create SMTP transporter
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: process.env.SMTP_USER ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          } : undefined,
        });
        
        // Send email via SMTP
        await transporter.sendMail({
          from: payload.from,
          to: payload.to,
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        });
        
        return { success: true };
      },
    },
  } : undefined,
  
  // Security
  enforcePrivateUsers: true,
  allowClientClassCreation: false,
  protectedFieldsTriggerExempt: true,
  protectedFieldsSaveResponseExempt: false,
  
  // Query limits
  maxLimit: 10000, // Maximum number of objects that can be returned in a single query
  
  // Trust loopback for the server-side SDK. Additional hosts are operator-selected.
  masterKeyIps: ['127.0.0.1', '::1', ...(process.env.PARSE_MASTER_KEY_IPS?.split(',').map(ip => ip.trim()).filter(Boolean) ?? [])],
  trustProxy: process.env.PARSE_TRUST_PROXY?.split(',').map(proxy => proxy.trim()).filter(Boolean) || ['loopback'],
};

// Create Parse Server instance
const parseServer = new ParseServer(parseServerConfig);
configureCouponClaims(parseServer.config.databaseController);

// Parse Dashboard Configuration
const dashboardConfig = {
  apps: [
    {
      serverURL: parseServerConfig.publicServerURL,
      appId: parseServerConfig.appId,
      masterKey: parseServerConfig.masterKey,
      appName: 'Ordox',
    },
  ],
  users: dashboardUser && dashboardPassword ? [
    {
      user: dashboardUser,
      pass: dashboardPassword,
    },
  ] : [],
  trustProxy: process.env.PARSE_DASHBOARD_TRUST_PROXY === '1' ? 1 : false,
};

/**
 * Seed the Plan class with default plans if they don't exist
 */
async function seedPlans() {
  try {
    const PlanClass = Parse.Object.extend('Plan');
    
    for (const [, planData] of Object.entries(plansConfig)) {
      const plan = planData as any;
      
      // Check if plan already exists
      const query = new Parse.Query(PlanClass);
      query.equalTo('name', plan.name);
      const existingPlan = await query.first({ useMasterKey: true });
      
      if (!existingPlan) {
        const newPlan = new PlanClass();
        newPlan.set('name', plan.name);
        newPlan.set('maxCustomComponents', plan.maxCustomComponents);
        newPlan.set('storage', plan.storage);
        newPlan.set('textGenerationLimit', plan.textGeneration.limit);
        newPlan.set('textGenerationModel', plan.textGeneration.model);
        newPlan.set('textGenerationApiUrl', plan.textGeneration.apiUrl);
        newPlan.set('imageGenerationLimit', plan.imageGeneration.limit);
        newPlan.set('imageGenerationModel', plan.imageGeneration.model);
        newPlan.set('publicModel', true);
        
        // Set public read ACL (anyone can see plans, no one can modify except master key)
        const acl = new Parse.ACL();
        acl.setPublicReadAccess(true);
        acl.setPublicWriteAccess(false);
        newPlan.setACL(acl);
        
        await newPlan.save(null, { useMasterKey: true });
        console.log(`Created plan: ${plan.name}`);
      }
    }
  } catch (error) {
    console.error('Failed to seed plans:', error);
  }
}

/**
 * Seed Parse.Config with models configuration if not already set
 */
async function seedModelsConfig() {
  try {
    const config = await Parse.Config.get({ useMasterKey: true });
    const existingModels = config.get('models');
    
    if (!existingModels) {
      await Parse.Config.save({ models: modelsConfig }, { models: true });
      console.log('Seeded models config to Parse.Config');
    } else {
      console.log('Models config already exists in Parse.Config');
    }
  } catch (error) {
    console.error('Failed to seed models config:', error);
  }
}

// Start server
const startServer = async () => {
  try {
    // Start Parse Server
    await parseServer.start();
    
    // Mount Parse Server at /parse
    app.use('/parse', parseServer.app);
    
    // Mount Parse Dashboard at /dashboard (only if credentials are set)
    if (dashboardUser && dashboardPassword) {
      const dashboard = new ParseDashboard(dashboardConfig, { 
        allowInsecureHTTP: process.env.NODE_ENV !== 'production' 
      });
      app.use('/dashboard', dashboard);
      console.log('Parse Dashboard available at /dashboard');
    }
    
    // Initialize Parse SDK for server-side operations
    Parse.initialize(
      parseServerConfig.appId,
      parseServerConfig.javascriptKey,
      parseServerConfig.masterKey
    );
    Parse.serverURL = parseServerConfig.serverURL;
    
    // Serve frontend static files in production
    if (process.env.NODE_ENV === 'production') {
      const frontendPath = [
        process.env.FRONTEND_DIST_PATH ? path.resolve(process.env.FRONTEND_DIST_PATH) : undefined,
        path.join(__dirname, '../../frontend/dist'),
        path.join(__dirname, '../frontend'),
      ].find(candidate => candidate && fs.existsSync(path.join(candidate, 'index.html')));
      if (frontendPath) {
        app.use(express.static(frontendPath));
        app.get('*', (req, res) => {
          res.sendFile(path.join(frontendPath, 'index.html'));
        });
      }
    }
    
    // Start HTTP server with LiveQuery support
    server.listen(PORT, HOST, async () => {
      console.log(`Server listening on ${HOST}:${PORT}`);
      
      // Seed data after server is fully running
      await seedPlans();
      await seedModelsConfig();
      console.log(`Parse Server: ${parseServerConfig.serverURL}`);
      console.log(`LiveQuery enabled for: ${parseServerConfig.liveQuery.classNames.join(', ')}`);
      
      // Debug OAuth config
      console.log(`Google OAuth enabled: ${!!process.env.GOOGLE_CLIENT_ID}`);
      
      if (!process.env.FAL_AI_API_KEY) {
        console.warn('WARNING: FAL_AI_API_KEY not set - AI image generation will not work');
      }
      
      if (!smtpEnabled) {
        console.log('SMTP is disabled. Use the local bootstrap command to create a verified operator account.');
      }
    });
    
    // Initialize LiveQuery server
    ParseServer.createLiveQueryServer(server, {}, parseServerConfig);
    
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;

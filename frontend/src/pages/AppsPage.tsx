import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { MdAdd, MdFolder, MdPeople, MdEdit, MdVisibility, MdLogout, MdSettings, MdRefresh, MdDelete, MdOpenInNew, MdRocketLaunch, MdLightbulb, MdContentCopy, MdPause } from 'react-icons/md';
import { appStore } from '../stores/AppStore';
import { authStore } from '../stores/AuthStore';
import { ordoStore } from '../stores/OrdoStore';
import { parseService, Parse } from '../services/ParseService';
import { showToast } from '../utils/toast';

interface UserPlan {
  id: string;
  appName?: string;
  appIdea?: string;
  appIcon?: string;
  screens?: { name: string; description: string }[];
  features?: { name: string; description: string }[];
  theme?: { name: string; colors: any };
  createdAt: Date;
  updatedAt: Date;
}

interface SelectedTemplate {
  id: string;
  title: string;
  description?: string;
  displayImage?: string;
}

const AppsPage = observer(() => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const createModalRef = useRef<HTMLDialogElement>(null);
  const deleteModalRef = useRef<HTMLDialogElement>(null);
  const [appName, setAppName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [description, setDescription] = useState('');
  const [userPlans, setUserPlans] = useState<UserPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<UserPlan | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<SelectedTemplate | null>(null);
  const [planToDelete, setPlanToDelete] = useState<UserPlan | null>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [isDeletingPlan, setIsDeletingPlan] = useState(false);
  const [isCreatingFromTemplate, setIsCreatingFromTemplate] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [requestIntendedUse, setRequestIntendedUse] = useState('');
  const [requestOccupation, setRequestOccupation] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const requestModalRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const init = async () => {
      // Only fetch apps if haven't been loaded yet
      if (appStore.apps.length === 0) {
        appStore.fetchApps().catch((error) => {
          console.error('Failed to load apps:', error);
          showToast('Failed to load apps', 'error');
          
          // If authentication error, logout and redirect
          if (error.code === 209 || error.message?.includes('Invalid session')) {
            authStore.logout();
            navigate('/login', { replace: true });
          }
        });
      }
      
      // Link plan first (if needed), then fetch plans
      await linkPlanFromCookie();
      await fetchUserPlans();

      // Check for template ID (from URL params or sessionStorage)
      const templateIdFromUrl = searchParams.get('templateId');
      const templateIdFromStorage = sessionStorage.getItem('pendingTemplateId');
      const templateId = templateIdFromUrl || templateIdFromStorage;

      if (templateId) {
        // Clear from storage and URL
        sessionStorage.removeItem('pendingTemplateId');
        if (templateIdFromUrl) {
          setSearchParams({}, { replace: true });
        }
        
        // Load template info and open modal
        loadTemplateAndOpenModal(templateId);
      }
    };
    
    init();
  }, []);

  const loadTemplateAndOpenModal = async (templateId: string) => {
    try {
      const { template } = await parseService.getTemplate(templateId);
      setSelectedTemplate({
        id: templateId,
        title: template.title,
        description: template.description,
        displayImage: template.displayImage,
      });
      setAppName(template.title);
      setDescription(template.description || '');
      createModalRef.current?.showModal();
    } catch (error) {
      console.error('Failed to load template:', error);
      showToast('Template not found or unavailable', 'error');
    }
  };

  const fetchUserPlans = async () => {
    try {
      setIsLoadingPlans(true);
      const plans = await parseService.ordoGetUserPlans();
      setUserPlans(plans);
    } catch (error: any) {
      console.error('Failed to fetch user plans:', error);
      
      // If authentication error, logout and redirect
      if (error.code === 209 || error.message?.includes('Invalid session')) {
        authStore.logout();
        navigate('/login', { replace: true });
      }
    } finally {
      setIsLoadingPlans(false);
    }
  };

  const linkPlanFromCookie = async () => {
    // Check both URL param and cookie for plan ID
    const planIdFromUrl = searchParams.get('plan');
    const planIdFromCookie = ordoStore.getPlanIdFromCookie();
    const planId = planIdFromUrl || planIdFromCookie;
    
    if (planId) {
      try {
        await parseService.ordoLinkPlanToUser(planId);
        ordoStore.clearPlanCookie();
        // Clear URL param
        if (planIdFromUrl) {
          setSearchParams({}, { replace: true });
        }
      } catch (error) {
        console.error('Failed to link plan:', error);
        ordoStore.clearPlanCookie();
        // Clear URL param on error too
        if (planIdFromUrl) {
          setSearchParams({}, { replace: true });
        }
      }
    }
  };

  // Auto-generate subdomain from app name
  useEffect(() => {
    if (appName) {
      const generated = appName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
        .replace(/\s+/g, '-') // Replace spaces with dashes
        .replace(/-+/g, '-') // Remove multiple dashes
        .replace(/^-|-$/g, '') // Remove leading/trailing dashes
        .substring(0, 15); // Max 15 chars
      setSubdomain(generated);
    }
  }, [appName]);

  const handleCreateApp = () => {
    setAppName('');
    setSubdomain('');
    setDescription('');
    setCouponCode('');
    setSelectedPlan(null);
    setSelectedTemplate(null);
    createModalRef.current?.showModal();
  };

  const handleImplementPlan = (plan: UserPlan) => {
    setAppName(plan.appName || '');
    setSubdomain('');
    setDescription(plan.appIdea || '');
    setCouponCode('');
    setSelectedPlan(plan);
    setSelectedTemplate(null);
    createModalRef.current?.showModal();
  };

  const handleDeletePlan = (plan: UserPlan) => {
    setPlanToDelete(plan);
    deleteModalRef.current?.showModal();
  };

  const confirmDeletePlan = async () => {
    if (!planToDelete) return;
    
    try {
      setIsDeletingPlan(true);
      await parseService.ordoDeletePlan(planToDelete.id);
      setUserPlans(prev => prev.filter(p => p.id !== planToDelete.id));
      showToast('Plan deleted', 'success');
      deleteModalRef.current?.close();
      setPlanToDelete(null);
    } catch (error: any) {
      showToast(error.message || 'Failed to delete plan', 'error');
    } finally {
      setIsDeletingPlan(false);
    }
  };

  const handleSubmitCouponRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!requestOccupation.trim() || !requestIntendedUse.trim()) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    
    try {
      setIsSubmittingRequest(true);
      await Parse.Cloud.run('submitCouponRequest', {
        occupation: requestOccupation.trim(),
        intendedUse: requestIntendedUse.trim(),
      });
      showToast('Request submitted! We will review it and contact you via email.', 'success');
      requestModalRef.current?.close();
      setRequestOccupation('');
      setRequestIntendedUse('');
    } catch (error: any) {
      showToast(error.message || 'Failed to submit request', 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleSubmitCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!appName.trim() || appName.length < 3 || appName.length > 15) {
      showToast('App name must be between 3 and 15 characters', 'error');
      return;
    }

    // Validate subdomain
    if (!subdomain.trim() || subdomain.length < 3 || subdomain.length > 15) {
      showToast('Subdomain must be between 3 and 15 characters', 'error');
      return;
    }

    // Validate subdomain format
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(subdomain)) {
      showToast('Subdomain can only contain lowercase letters, numbers, and dashes', 'error');
      return;
    }

    // Validate coupon code
    if (!couponCode.trim()) {
      showToast('Coupon code is required', 'error');
      return;
    }

    try {
      createModalRef.current?.close();

      if (selectedTemplate) {
        // Create from template
        setIsCreatingFromTemplate(true);
        const result = await parseService.createAppFromTemplate(
          selectedTemplate.id,
          appName.trim(),
          subdomain.trim(),
          description.trim(),
          couponCode.trim()
        );
        
        setSelectedTemplate(null);
        setCouponCode('');
        showToast(`App "${result.appName}" created from template`, 'success');
        
        // Refresh apps list
        await appStore.fetchApps();
      } else {
        // Regular app creation
        await appStore.createApp(
          appName.trim(), 
          subdomain.trim(), 
          description.trim(),
          selectedPlan?.id, // Pass planId to set plan pointer and copy icon
          couponCode.trim()
        );
        
        // Plan is already linked via pointer, no need for separate linking
        
        setSelectedPlan(null);
        setCouponCode('');
        showToast('App created', 'success');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to create app';
      showToast(errorMessage, 'error');
    } finally {
      setIsCreatingFromTemplate(false);
    }
  };

  const handleSubdomainChange = (value: string) => {
    // Only allow lowercase alphanumeric and dashes
    const cleaned = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .substring(0, 15);
    setSubdomain(cleaned);
  };

  const handleLogout = () => {
    authStore.logout();
    window.location.href = '/';
  };

  const handleRetryDeployment = async (appId: string) => {
    try {
      await appStore.retryDeployment(appId);
      showToast('Retrying deployment...', 'info');
    } catch (error: any) {
      showToast(error.message || 'Failed to retry deployment', 'error');
    }
  };

  const handleDeleteFailedApp = async (appId: string, appName: string) => {
    if (!window.confirm(`Delete "${appName}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      await appStore.deleteApp(appId);
      showToast('App deleted successfully', 'success');
    } catch (error: any) {
      showToast(error.message || 'Failed to delete app', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-6">
        <div className="navbar-start">
          <Link to="/" className="flex items-center gap-2">
            <img src="/brand/ordox-logo-sm.png" alt="Ordox" className="w-8 h-8" />
            <span className="text-xl font-bold">Ordox</span>
          </Link>
        </div>
        <div className="navbar-end gap-2">
          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
              <div className="w-10 rounded-full">
                {authStore.avatarUrl ? (
                  <img src={authStore.avatarUrl} alt={authStore.user?.email} className="object-cover" />
                ) : (
                  <div className="bg-primary text-primary-content flex items-center justify-center w-full h-full">
                    {authStore.user?.email?.[0]?.toUpperCase()}
                  </div>
                )}
              </div>
            </div>
            <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52">
              <li className="menu-title">
                <span>{authStore.user?.email}</span>
              </li>
              <li>
                <Link to="/settings"> <MdSettings size={18} /> User Settings</Link>
              </li>
              <li>
                <a onClick={handleLogout}>
                  <MdLogout size={18} />
                  Logout
                </a>
              </li>
            </ul>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-[350px_1fr] gap-8">
          {/* Left Column - Plans */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <MdLightbulb size={24} className="text-warning" />
                  <h2 className="text-xl font-semibold">App Plans</h2>
                </div>
                <p className="text-xs text-base-content/70 mt-1 ml-8">
                  {userPlans.length} {userPlans.length === 1 ? 'plan' : 'plans'}
                </p>
              </div>
              <button 
                onClick={async () => {
                  await ordoStore.clearSession();
                  navigate('/');
                }}
                className="btn btn-primary btn-sm gap-2"
              >
                <MdAdd size={18} />
                New Plan
              </button>
            </div>
            
            {isLoadingPlans ? (
              <div className="flex justify-center py-8">
                <span className="loading loading-spinner loading-md"></span>
              </div>
            ) : userPlans.length === 0 ? (
              <div className="card bg-base-100 border border-base-300">
                <div className="card-body p-6 text-center">
                  <MdLightbulb size={40} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm text-base-content/70">No plans yet</p>
                  <p className="text-xs text-base-content/50">
                    <Link to="/" className="link link-primary">Chat with Ordo</Link> to create an app plan
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {userPlans.map((plan) => (
                  <div key={plan.id} className="card bg-gradient-to-br from-primary/10 to-secondary/10 border border-primary/20">
                    <div className="card-body p-4">
                      <div className="flex gap-3">
                        {/* App Icon */}
                        <div className="flex-shrink-0">
                          {plan.appIcon ? (
                            <img
                              src={plan.appIcon}
                              alt={plan.appName || 'App icon'}
                              className="w-14 h-14 rounded-xl object-cover border border-base-300 shadow-sm"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-base-300/50 border border-base-300 flex items-center justify-center">
                              <MdLightbulb size={24} className="text-base-content/30" />
                            </div>
                          )}
                        </div>
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold truncate">{plan.appName || 'Untitled App'}</h3>
                            <button
                              className="btn btn-ghost btn-xs btn-square text-base-content/50 hover:text-error flex-shrink-0"
                              onClick={() => handleDeletePlan(plan)}
                              title="Delete plan"
                            >
                              <MdDelete size={16} />
                            </button>
                          </div>
                          {plan.appIdea && (
                            <p className="text-xs text-base-content/70 line-clamp-2 mt-1">{plan.appIdea}</p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {plan.screens?.slice(0, 3).map((screen, i) => (
                              <span key={i} className="badge badge-xs badge-outline">{screen.name}</span>
                            ))}
                            {plan.screens && plan.screens.length > 3 && (
                              <span className="badge badge-xs badge-ghost">+{plan.screens.length - 3}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        className="btn btn-primary btn-sm gap-1 mt-3 w-full"
                        onClick={() => handleImplementPlan(plan)}
                      >
                        <MdRocketLaunch size={16} />
                        Implement
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column - Apps */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold">My Apps</h2>
              </div>
              <button 
                className="btn btn-primary btn-sm gap-2" 
                onClick={handleCreateApp}
              >
                <MdAdd size={18} />
                New App
              </button>
            </div>

            {appStore.isLoading ? (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : appStore.apps.length === 0 ? (
              <div className="card bg-base-100 border border-base-300">
                <div className="card-body text-center py-12">
                  <MdFolder size={48} className="mx-auto mb-2 opacity-30" />
                  <h3 className="font-semibold mb-1">No apps yet</h3>
                  <p className="text-sm text-base-content/70 mb-4">Create your first app to get started</p>
                  <button 
                    className="btn btn-primary btn-sm gap-2 mx-auto" 
                    onClick={handleCreateApp}
                  >
                    <MdAdd size={18} />
                    Create App
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {appStore.apps.map((app) => {
              const status = app.deploymentStatus || 'deployed';
              const isDeploying = status === 'pending' || status === 'deploying';
              const isFailed = status === 'failed';
              const isDeployed = status === 'deployed';
              const isDeleting = status === 'deleting';
              
              return (
                <div key={app._id} className="card bg-base-100 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="card-body">
                    <div className="flex items-start gap-3 mb-2">
                      {/* App Icon */}
                      {app.icon ? (
                        <img 
                          src={app.icon} 
                          alt={`${app.name} icon`}
                          className="w-12 h-12 rounded-lg flex-shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-base-300 flex items-center justify-center flex-shrink-0">
                          <MdFolder size={24} className="text-base-content/40" />
                        </div>
                      )}
                      
                      {/* App Name and Badge */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <h2 className="card-title">{app.name}</h2>
                          {app.isShared && !isDeleting && (
                            <div className="badge badge-sm gap-1 flex-shrink-0">
                              {app.permission === 'view' ? (
                                <>
                                  <MdVisibility size={14} />
                                  View
                                </>
                              ) : (
                                <>
                                  <MdEdit size={14} />
                                  Edit
                                </>
                              )}
                            </div>
                          )}
                          {isDeleting && (
                            <div className="badge badge-error badge-sm gap-1 flex-shrink-0">
                              <span className="loading loading-spinner loading-xs"></span>
                              Deleting
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {app.description && (
                      <p className="text-sm text-base-content/70 line-clamp-2">{app.description}</p>
                    )}

                    {/* Deployment Status */}
                    {isDeploying && !isDeleting && (
                      <div className="alert alert-info py-2 mt-2">
                        <span className="loading loading-spinner loading-xs"></span>
                        <span className="text-xs">
                          {status === 'pending' ? 'Creating...' : 'Deploying...'}
                        </span>
                      </div>
                    )}

                    {isFailed && !isDeleting && (
                      <div className="alert alert-error py-2 mt-2">
                        <span className="text-xs">Deployment failed</span>
                      </div>
                    )}

                    {isDeployed && app.appUrl && !isDeleting && (
                      <div className="flex items-center gap-2 mt-2">
                        <a
                          href={app.appUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline flex items-center gap-1 truncate"
                        >
                          {app.appUrl.replace('https://', '')}
                          <MdOpenInNew size={12} />
                        </a>
                      </div>
                    )}

                    {isDeployed && app.containerRunning === false && !isDeleting && (
                      <div className="alert alert-warning py-2 mt-2">
                        <MdPause size={14} />
                        <span className="text-xs">Container stopped</span>
                      </div>
                    )}

                    {!isDeleting && (
                      <div className="flex items-center justify-between text-xs text-base-content/60 mt-2">
                        <div className="flex items-center gap-2">
                          {app.isShared ? (
                            <>
                              <MdPeople size={16} />
                              <span>Shared with you</span>
                            </>
                          ) : (
                            <>
                              <MdFolder size={16} />
                              <span>Owner</span>
                            </>
                          )}
                        </div>
                        {isDeployed && app.dockerImageVersion && (
                          <span className="text-base-content/40">v{app.dockerImageVersion}</span>
                        )}
                      </div>
                    )}

                    <div className="card-actions justify-end mt-4">
                      {isFailed && app.permission === 'owner' && !isDeleting && (
                        <>
                          <button
                            className="btn btn-ghost btn-sm gap-2 btn-error"
                            onClick={() => handleDeleteFailedApp(app._id, app.name)}
                          >
                            <MdDelete size={16} />
                            Delete
                          </button>
                          <button
                            className="btn btn-primary btn-sm gap-2"
                            onClick={() => handleRetryDeployment(app._id)}
                          >
                            <MdRefresh size={16} />
                            Retry
                          </button>
                        </>
                      )}
                      
                      {!isFailed && !isDeleting && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => navigate(`/apps/${app._id}`)}
                          disabled={isDeploying || isDeleting}
                        >
                          {isDeploying ? 'Creating...' : 'Open'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create App Modal */}
      <dialog ref={createModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">
            {selectedTemplate ? 'Mix Template' : selectedPlan ? 'Implement Your Plan' : 'Create New App'}
          </h3>
          
          {selectedTemplate && (
            <div className="alert alert-info mb-4">
              {selectedTemplate.displayImage ? (
                <img 
                  src={selectedTemplate.displayImage} 
                  alt="Template preview" 
                  className="w-12 h-12 rounded-lg flex-shrink-0 object-cover"
                />
              ) : (
                <MdContentCopy size={20} />
              )}
              <div>
                <p className="text-sm font-medium">Creating app from template</p>
                <p className="text-xs opacity-80">{selectedTemplate.title}</p>
              </div>
            </div>
          )}

          {selectedPlan && !selectedTemplate && (
            <div className="alert alert-info mb-4">
              {selectedPlan.appIcon ? (
                <img 
                  src={selectedPlan.appIcon} 
                  alt="App icon" 
                  className="w-10 h-10 rounded-lg flex-shrink-0"
                />
              ) : (
                <MdLightbulb size={20} />
              )}
              <div>
                <p className="text-sm font-medium">Creating app from your plan</p>
                {selectedPlan.screens && selectedPlan.screens.length > 0 && (
                  <p className="text-xs opacity-80">
                    Includes {selectedPlan.screens.length} screens: {selectedPlan.screens.map(s => s.name).join(', ')}
                  </p>
                )}
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmitCreate}>
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">App Name *</legend>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="My Awesome App"
                className="input w-full"
                required
                minLength={3}
                maxLength={15}
              />
              <p className="label text-xs">3-15 characters</p>
            </fieldset>
            
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Subdomain *</legend>
              <input
                type="text"
                value={subdomain}
                onChange={(e) => handleSubdomainChange(e.target.value)}
                placeholder="my-awesome-app"
                className="input w-full"
                required
                minLength={3}
                maxLength={15}
              />
              <p className="label text-xs text-base-content/70">
                Your app will be available at: <span className="font-medium">https://{subdomain || 'your-subdomain'}.ordox.app</span>
              </p>
            </fieldset>
            
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Description</legend>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A brief description of your app"
                className="textarea w-full"
                rows={3}
              />
              <p className="label">Optional</p>
            </fieldset>
            
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Coupon Code *</legend>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => {
                  const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
                  setCouponCode(raw.match(/.{1,4}/g)?.join('-') || '');
                }}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                className="input w-full font-mono"
                maxLength={19}
                required
              />
              <div className="flex items-center justify-between mt-1">
                <p className="label text-xs">One coupon required per app</p>
                <button
                  type="button"
                  className="link link-primary text-xs"
                  onClick={(e) => {
                    e.preventDefault();
                    requestModalRef.current?.showModal();
                  }}
                >
                  Request a coupon
                </button>
              </div>
            </fieldset>
            <div className="modal-action">
              <button 
                type="button" 
                className="btn" 
                onClick={() => { 
                  createModalRef.current?.close(); 
                  setSelectedPlan(null); 
                  setSelectedTemplate(null);
                  setAppName('');
                  setDescription('');
                  setSubdomain('');
                  setCouponCode('');
                }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary gap-2"
                disabled={isCreatingFromTemplate}
              >
                {isCreatingFromTemplate ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  (selectedPlan || selectedTemplate) && <MdRocketLaunch size={18} />
                )}
                {selectedTemplate ? 'Mix & Deploy' : selectedPlan ? 'Create & Implement' : 'Create & Deploy'}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button onClick={() => { setSelectedPlan(null); setSelectedTemplate(null); }}>close</button>
        </form>
      </dialog>

      {/* Delete Plan Modal */}
      <dialog ref={deleteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Delete Plan</h3>
          <p className="text-base-content/70">
            Are you sure you want to delete <span className="font-semibold">{planToDelete?.appName || 'this plan'}</span>? This action cannot be undone.
          </p>
          <div className="modal-action">
            <button 
              className="btn" 
              onClick={() => { deleteModalRef.current?.close(); setPlanToDelete(null); }}
              disabled={isDeletingPlan}
            >
              Cancel
            </button>
            <button 
              className="btn btn-error gap-2" 
              onClick={confirmDeletePlan}
              disabled={isDeletingPlan}
            >
              {isDeletingPlan ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <MdDelete size={18} />
              )}
              Delete
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>

      {/* Request Coupon Modal */}
      <dialog ref={requestModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Request a Coupon</h3>
          <p className="text-base-content/70 mb-4">
            Tell us a bit about yourself and we will review your request.
          </p>
          <form onSubmit={handleSubmitCouponRequest}>
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Occupation *</legend>
              <input
                type="text"
                value={requestOccupation}
                onChange={(e) => setRequestOccupation(e.target.value)}
                placeholder="e.g. Software Developer, Student, Designer"
                className="input w-full"
                required
              />
            </fieldset>
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Intended Use *</legend>
              <textarea
                value={requestIntendedUse}
                onChange={(e) => setRequestIntendedUse(e.target.value)}
                placeholder="Tell us what you plan to build with Ordox"
                className="textarea w-full"
                rows={3}
                required
              />
            </fieldset>
            <div className="modal-action">
              <button 
                type="button" 
                className="btn" 
                onClick={() => { 
                  requestModalRef.current?.close();
                  setRequestOccupation('');
                  setRequestIntendedUse('');
                }}
                disabled={isSubmittingRequest}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={isSubmittingRequest}
              >
                {isSubmittingRequest ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  'Submit Request'
                )}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </div>
  );
});

export default AppsPage;


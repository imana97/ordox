import { observer } from 'mobx-react-lite';
import ChoiceCard from './ChoiceCard';
import ThemeCard from './ThemeCard';
import ConfirmCard from './ConfirmCard';
import SliderCard from './SliderCard';
import type { CardDefinition } from '../../../stores/OrdoStore';

interface CardRendererProps {
  cards: CardDefinition[];
  onCardResponse: (cardId: string, value: any) => void;
  disabled?: boolean;
}

const CardRenderer = observer(({
  cards,
  onCardResponse,
  disabled = false,
}: CardRendererProps) => {
  if (!cards || cards.length === 0) return null;

  return (
    <div className="space-y-3 mt-3">
      {cards.map((card) => {
        switch (card.type) {
          case 'choice':
            return (
              <ChoiceCard
                key={card.id}
                id={card.id}
                title={card.title}
                options={card.options || []}
                multiSelect={card.multiSelect || false}
                onSelect={(value) => onCardResponse(card.id, value)}
                disabled={disabled}
              />
            );

          case 'theme':
            return (
              <ThemeCard
                key={card.id}
                id={card.id}
                themeName={card.themeName}
                colors={card.colors}
                themes={card.themes}
                onSelect={(theme) => onCardResponse(card.id, theme)}
                disabled={disabled}
              />
            );

          case 'confirm':
            return (
              <ConfirmCard
                key={card.id}
                id={card.id}
                title={card.title || 'Confirm'}
                onConfirm={(confirmed) => onCardResponse(card.id, confirmed)}
                disabled={disabled}
              />
            );

          case 'slider':
            return (
              <SliderCard
                key={card.id}
                id={card.id}
                title={card.title}
                label={card.label}
                min={card.min ?? 1}
                max={card.max ?? 10}
                step={card.step ?? 1}
                defaultValue={card.defaultValue}
                onSelect={(value) => onCardResponse(card.id, value)}
                disabled={disabled}
              />
            );

          default:
            console.warn(`Unknown card type: ${(card as any).type}`);
            return null;
        }
      })}
    </div>
  );
});

export default CardRenderer;

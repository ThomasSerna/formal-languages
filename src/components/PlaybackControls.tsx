import './PlaybackControls.css';

export interface PlaybackProps {
  playing: boolean;
  speed: number;
  onSpeed: (speed: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onReset: () => void;
  onTogglePlay: () => void;
}

interface Props extends PlaybackProps {
  canAdvance: boolean;
  canRewind: boolean;
  canReset: boolean;
}

export default function PlaybackControls({
  playing, speed, canAdvance, canRewind, canReset,
  onPrevious, onTogglePlay, onNext, onReset, onSpeed,
}: Props) {
  const action = playing ? 'Pausar' : 'Reproducir';
  return (
    <div className="playback" role="group" aria-label="Controles de reproducción">
      <button type="button" className="step-control" disabled={!canRewind} onClick={onPrevious} aria-label="Anterior" title="Paso anterior">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h2v14H5zM18 5 8 12l10 7Z" /></svg>
        <span>Anterior</span>
      </button>
      <button type="button" className="primary play-control" disabled={!canAdvance && !playing} onClick={onTogglePlay} aria-label={action} title={action}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.7Q7 3 8.6 4L21 12 8.6 20Q7 21 7 19.3Z'} />
        </svg>
      </button>
      <button type="button" className="step-control" disabled={!canAdvance} onClick={onNext} aria-label="Paso siguiente" title="Paso siguiente">
        <span>Siguiente</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5h2v14h-2zM6 5l10 7-10 7Z" /></svg>
      </button>
      <button type="button" className="text-button" disabled={!canReset} onClick={onReset} aria-label="Reiniciar" title="Reiniciar">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 10a7.5 7.5 0 1 1 .4 6M5 4v6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <select aria-label="Velocidad" value={speed} onChange={event => onSpeed(Number(event.target.value))}>
        <option value={1400}>Lenta</option>
        <option value={800}>Normal</option>
        <option value={300}>Rápida</option>
      </select>
    </div>
  );
}

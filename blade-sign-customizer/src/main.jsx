import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownToLine, ArrowRight, Badge, Box, Check, ChevronDown, Circle, Diamond, Flag,
  Frame, Hexagon, ImagePlus, Layers3, Lightbulb, Maximize2, Moon, PanelTop, PenTool,
  RectangleHorizontal, RotateCcw, ScanLine, Settings2, Shapes, Shield, Sparkles, Square, Sun, X,
} from 'lucide-react';
import { dimensionLabel, fonts, initialDesign, lighting, loadDesign, materials, mounts, saveDesign, shapes, sizeLabel, types } from './catalog.js';
import { backgrounds, decodedBackground, loadBackground } from './backgrounds.js';
import { renderPreview } from './preview.js';
import { formatPrice, getBladePrice } from './pricing.js';
import './styles.css';

const typeIcons = [PanelTop, Lightbulb, Flag, Layers3, Frame, Sparkles, Shapes, PenTool];
const shapeIcons = [Circle, Square, RectangleHorizontal, Circle, PanelTop, Shield, Diamond, Hexagon, Flag, Badge];
const views = ['Storefront', 'Front', 'Back', 'Profile'];
const tabs = ['Construction', 'Artwork', 'Review'];
const emptyImage = { image: null, failed: false };

function useImage(src) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    image.onload = () => setLoaded({ src, image, failed: false });
    image.onerror = () => setLoaded({ src, image: null, failed: true });
    image.src = src;
    return () => { image.onload = image.onerror = null; };
  }, [src]);
  return loaded?.src === src ? loaded : emptyImage;
}

function usePresetBackground(src) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!src) return;
    let current = true;
    const entry = loadBackground(src);
    if (entry.image) setLoaded({ src, image: entry.image, failed: false });
    else entry.ready.then(
      image => { if (current) setLoaded({ src, image, failed: false }); },
      () => { if (current) setLoaded({ src, image: null, failed: true }); },
    );
    return () => { current = false; };
  }, [src]);
  const decoded = decodedBackground(src);
  return decoded ? { image: decoded, failed: false } : src && loaded?.src === src ? loaded : emptyImage;
}

function warmBackground(background) {
  loadBackground(background.source, 'low').ready.catch(() => {});
}

function SelectField({ label, value, options, onChange }) {
  return <label className="field">
    <span>{label}</span>
    <span className="select-wrap">
      <select value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  </label>;
}

function ColorField({ label, color, onChange }) {
  return <label className="field">
    <span>{label}</span>
    <span className="color-control">
      <input type="color" value={color} onChange={event => onChange(event.target.value)} />
      <span>{color.toUpperCase()}</span>
    </span>
  </label>;
}

function DimensionField({ label, value, unit, onChange, disabled }) {
  const [draft, setDraft] = useState(null);
  const restore = () => setDraft(null);
  const scale = unit === 'mm' ? 25.4 : 1;
  const min = (label === 'Depth' ? 0.0625 : 1) * scale;
  const max = (label === 'Depth' ? 24 : 240) * scale;
  return <label className="field">
    <span>{label}</span>
    <span className="unit-control">
      <input type="number" min={min} max={max} step="any" disabled={disabled}
        value={draft ?? dimensionLabel(value, unit)}
        onChange={event => {
          const next = event.target.value;
          setDraft(next);
          if (next !== '' && Number(next) >= min - 0.0005 && Number(next) <= max + 0.0005) onChange(Number(next) / scale);
        }}
        onBlur={restore}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
      />
      <small>{unit}</small>
    </span>
  </label>;
}

function Upload({ label, value, onChange, accept, helper }) {
  const [error, setError] = useState('');
  const currentUpload = useRef(0);
  useEffect(() => () => { currentUpload.current++; }, []);
  async function upload(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    const id = ++currentUpload.current;
    setError('');
    if (!accept.split(',').includes(file.type) || file.size > 800 * 1024) {
      setError('Choose a supported image under 800 KB.');
      return;
    }
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = data;
      await image.decode();
      if (id === currentUpload.current) onChange(data);
    } catch {
      if (id === currentUpload.current) setError('This image could not be opened.');
    }
  }
  return <div className="upload-wrap">
    <label className="upload">
      <ImagePlus size={20} />
      <span><strong>{value ? 'Replace ' + label : 'Upload ' + label}</strong><small>{helper}</small></span>
      <input type="file" accept={accept} onChange={upload} />
    </label>
    {value && <button type="button" className="text-button" onClick={() => { currentUpload.current++; setError(''); onChange(''); }}>Remove {label}</button>}
    {error && <small role="alert" className="error">{error}</small>}
  </div>;
}

function BackgroundPicker({ background, selectBackground }) {
  return <section className="background-picker" aria-label="Preview background">
    <div className="background-heading"><h2>Background</h2><span>{background.name}</span></div>
    <div className="background-options" role="group" aria-label="Choose a background">
      {backgrounds.map(item => <button key={item.id} type="button" className="background-option"
        aria-pressed={background.id === item.id} onClick={() => selectBackground(item.id)}
        onPointerEnter={() => warmBackground(item)} onFocus={() => warmBackground(item)}>
        <img src={item.thumbnail} alt="" width="82" height="54" draggable={false} /><span>{item.name}</span>
      </button>)}
    </div>
  </section>;
}

function Build({ design, update, openArtwork }) {
  const locked = shapes.find(shape => shape.id === design.shape).locked;
  function selectType(type) {
    const { id, material, light, mount, depth } = type;
    update({ type: id, material, light, mount, depth });
  }
  function selectShape(shape) {
    update({ shape: shape.id, ...(shape.locked ? { height: design.width } : {}) });
  }
  return <>
    <section className="form-section type-section">
      <h2>Sign type</h2>
      <p>Choose a construction to start with.</p>
      <div className="type-grid">
        {types.map((type, index) => {
          const Icon = typeIcons[index];
          return <button key={type.id} type="button" className="type-card" aria-pressed={type.id === design.type} onClick={() => selectType(type)}>
            <Icon size={18} strokeWidth={1.65} />
            <span><strong>{type.name}</strong><small>{type.detail}</small></span>
            {type.id === design.type && <Check className="card-check" size={13} />}
          </button>;
        })}
      </div>
    </section>
    <section className="form-section">
      <h2>Shape & size</h2>
      <div className="shape-grid">
        {shapes.map((shape, index) => {
          const Icon = shapeIcons[index];
          return <button key={shape.id} type="button" aria-pressed={shape.id === design.shape} onClick={() => selectShape(shape)}>
            <Icon size={17} strokeWidth={1.7} className={shape.id === 'oval' ? 'oval-icon' : ''} />
            <span>{shape.name}</span>
          </button>;
        })}
      </div>
      {design.shape === 'custom' && <Upload label="cut outline" value={design.customCut} onChange={customCut => update({ customCut })}
        accept="image/png,image/webp,image/svg+xml" helper="Transparent PNG, WebP or SVG · 800 KB max" />}
      <div className="unit-row">
        <span>Dimensions</span>
        <div className="segmented" aria-label="Measurement units">
          {['in', 'mm'].map(units => <button key={units} type="button" aria-pressed={design.units === units} onClick={() => update({ units })}>{units}</button>)}
        </div>
      </div>
      <div className="fields three">
        <DimensionField label="Width" value={design.width} unit={design.units} onChange={width => update({ width, ...(locked ? { height: width } : {}) })} />
        <DimensionField label="Height" disabled={locked} value={design.height} unit={design.units} onChange={height => update({ height })} />
        <DimensionField label="Depth" value={design.depth} unit={design.units} onChange={depth => update({ depth })} />
      </div>
    </section>
    <section className="form-section">
      <h2>Material & mounting</h2>
      <div className="fields">
        <SelectField label="Face material" value={design.material} options={materials} onChange={material => update({ material })} />
        <SelectField label="Bracket" value={design.mount} options={mounts} onChange={mount => update({ mount })} />
        <ColorField label="Face color" color={design.faceColor} onChange={faceColor => update({ faceColor })} />
        <ColorField label="Hardware color" color={design.frameColor} onChange={frameColor => update({ frameColor })} />
      </div>
    </section>
    <section className="form-section">
      <h2>Lighting</h2>
      <div className="fields">
        <SelectField label="Light style" value={design.light} options={lighting} onChange={light => update({ light })} />
        {design.light !== 'Unlit' && <SelectField label="Light color" value={design.temperature} options={['Warm', 'Neutral', 'Cool']} onChange={temperature => update({ temperature })} />}
      </div>
    </section>
    <button className="button primary next" type="button" onClick={openArtwork}>Continue to artwork <ArrowRight size={17} /></button>
  </>;
}

function Artwork({ design, update, chooseView, openReview }) {
  const [side, setSide] = useState('front');
  const face = design[side];
  const edit = patch => update(previous => ({ [side]: { ...previous[side], ...patch } }));
  function selectFace(nextSide) {
    setSide(nextSide);
    chooseView(nextSide === 'front' ? 'Front' : 'Back');
  }
  return <>
    <section className="form-section">
      <h2>Sign faces</h2>
      <div className="fields">
        <SelectField label="Back face" value={design.reverse} options={['Match front', 'Separate artwork', 'Blank back']} onChange={reverse => {
          update({ reverse });
          if (reverse !== 'Separate artwork') setSide('front');
        }} />
      </div>
      {design.reverse === 'Separate artwork' && <div className="segmented artwork-sides" aria-label="Face to edit">
        {['front', 'back'].map(item => <button key={item} type="button" aria-pressed={item === side} onClick={() => selectFace(item)}>{item}</button>)}
      </div>}
    </section>
    <section className="form-section">
      <h2>{side === 'front' ? 'Front artwork' : 'Back artwork'}</h2>
      <Upload key={side} label="artwork" value={face.artwork} onChange={artwork => edit({ artwork })}
        accept="image/png,image/jpeg,image/webp,image/svg+xml" helper="PNG, JPG, WebP or SVG · 800 KB max" />
      {face.artwork ? <div className="fields">
        <SelectField label="Image fit" value={face.fit === 'cover' ? 'Fill face' : 'Fit inside'} options={['Fit inside', 'Fill face']}
          onChange={option => edit({ fit: option === 'Fill face' ? 'cover' : 'contain' })} />
      </div> : <div className="fields">
        <label className="field full"><span>Main text</span><input value={face.title} maxLength={60} onChange={e => edit({ title: e.target.value })} /></label>
        <label className="field full"><span>Secondary text</span><input value={face.subtitle} maxLength={70} onChange={e => edit({ subtitle: e.target.value })} /></label>
        <SelectField label="Typeface" value={face.font} options={Object.keys(fonts)} onChange={font => edit({ font })} />
        <ColorField label="Text color" color={face.ink} onChange={ink => edit({ ink })} />
      </div>}
    </section>
    <button className="button primary next" type="button" onClick={openReview}>Review design <ArrowRight size={17} /></button>
  </>;
}

function download(url, filename, revoke = false) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  if (revoke) window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Review({ design, update, typeName }) {
  const shapeName = shapes.find(shape => shape.id === design.shape).name;
  const summary = [
    ['Construction', typeName], ['Shape', shapeName], ['Face size', sizeLabel(design)],
    ['Depth', `${dimensionLabel(design.depth, design.units)} ${design.units}`], ['Material', design.material],
    ['Bracket', design.mount], ['Lighting', design.light], ['Back face', design.reverse],
    ['Estimated price', formatPrice(getBladePrice(design))],
  ];
  function exportDetails() {
    const { width, height, depth, units, background, customBackground, placement, ...options } = design;
    const data = {
      construction: typeName, outline: shapeName,
      dimensions: { width: dimensionLabel(width, units), height: dimensionLabel(height, units), depth: dimensionLabel(depth, units), units },
      ...options,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    download(URL.createObjectURL(blob), 'blade-sign-design.json', true);
  }
  return <>
    <section className="form-section">
      <h2>Design details</h2>
      <dl className="summary-list">
        {summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <label className="field notes">
        <span>Project notes</span>
        <textarea rows={4} maxLength={1500} placeholder="Add details for your sign maker" value={design.notes} onChange={event => update({ notes: event.target.value })} />
      </label>
    </section>
    <button className="button primary next" type="button" onClick={exportDetails}><ArrowDownToLine size={17} /> Download specifications</button>
  </>;
}

function PricePopup({ cents }) {
  const previous = useRef(null);
  const [delta, setDelta] = useState(0);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (previous.current !== null && previous.current !== cents) {
      setDelta((cents - previous.current) / 100);
      setPulse(count => count + 1);
    }
    previous.current = cents;
  }, [cents]);

  useEffect(() => {
    if (!delta) return;
    const timer = setTimeout(() => setDelta(0), 2200);
    return () => clearTimeout(timer);
  }, [pulse, delta]);

  return <div className="price-pop" role="status" aria-live="polite">
    <span className="pop-label">Estimated price</span>
    <strong key={pulse} className="pop-total">{formatPrice(cents)}</strong>
    {delta !== 0 && <span key={'d' + pulse} className={'pop-delta ' + (delta > 0 ? 'up' : 'down')}>{delta > 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}</span>}
  </div>;
}

function App() {
  const [design, setDesign] = useState(loadDesign);
  const [tab, setTab] = useState('Construction');
  const [view, setView] = useState('Storefront');
  const [night, setNight] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(true);
  const priceCents = getBladePrice(design);
  const canvas = useRef(null);
  const dialog = useRef(null);
  const panel = useRef(null);
  const background = backgrounds.find(item => item.id === design.background) ?? backgrounds[0];
  const storefront = view === 'Storefront';
  const preset = usePresetBackground(background.source);
  const thumbnail = usePresetBackground(background.thumbnail);
  const scene = preset.image;
  const { image: front } = useImage(design.front.artwork);
  const { image: back } = useImage(design.back.artwork);
  const { image: cut } = useImage(design.customCut);
  const typeName = types.find(type => type.id === design.type).name;
  const drawingsReady = Boolean((!storefront || scene) &&
    (!design.front.artwork || front) && (!design.back.artwork || back) && (!design.customCut || cut));
  const update = patch => setDesign(previous => ({ ...previous, ...(typeof patch === 'function' ? patch(previous) : patch) }));

  useEffect(() => { setSaved(saveDesign(design)); }, [design]);
  useEffect(() => {
    if (!scene) return;
    const preload = () => backgrounds.forEach(warmBackground);
    const timer = window.setTimeout(preload, 140);
    return () => window.clearTimeout(timer);
  }, [scene]);
  useEffect(() => {
    const draw = () => {
      if (canvas.current) renderPreview(canvas.current, design, { scene: scene ?? thumbnail.image, front, back, cut }, view, night);
    };
    draw();
    if (!document.fonts) return;
    let current = true;
    Promise.allSettled([document.fonts.load('italic 400 40px "Instrument Serif"'), document.fonts.load('700 32px "DM Sans"')])
      .then(() => { if (current) draw(); });
    return () => { current = false; };
  }, [design, scene, thumbnail.image, front, back, cut, view, night]);

  function selectBackground(id) {
    if (id !== background.id) update({ background: id });
    setView('Storefront');
  }

  function selectTab(nextTab) {
    setTab(nextTab);
    if (panel.current && panel.current.getBoundingClientRect().top < 0) panel.current.scrollIntoView({ block: 'start' });
  }
  function exportPreview() {
    setError('');
    const filename = storefront ? background.id : view.toLowerCase();
    canvas.current.toBlob(blob => {
      if (blob) download(URL.createObjectURL(blob), `blade-sign-${filename}.png`, true);
      else setError('The mockup could not be downloaded. Try again.');
    });
  }
  function reset() {
    setDesign(initialDesign);
    setTab('Construction');
    setView('Storefront');
    setNight(false);
    setError('');
    dialog.current.close();
  }
  async function expand() {
    const stage = canvas.current.parentElement;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      setError('Fullscreen is unavailable in this browser.');
    }
  }
  return <>
    <header className="site-header">
      <div className="header-inner">
        <div className="brand"><div className="brand-icon"><Flag size={19} strokeWidth={1.8} /></div> <span>Signmakerz<small>DESIGN STUDIO</small></span></div>
        <button className="button reset" type="button" onClick={() => dialog.current.showModal()}><RotateCcw size={15} /> Reset design</button>
      </div>
    </header>
    <main className="shell">
      <div className="intro">
        <div>
          <h1>Blade Sign Studio<span>.</span></h1>
          <p>Design a projecting sign that feels right at home on your storefront.</p>
        </div>
        <button className="button primary download" type="button" disabled={!drawingsReady} onClick={exportPreview}><ArrowDownToLine size={17} /> Download mockup</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="workspace">
        <section className="preview-card" aria-label="Live preview">
          <div className="preview-header">
            <h2><ScanLine size={17} /> Live preview</h2>
            <div className="segmented day-night" aria-label="Scene lighting">
              <button type="button" aria-pressed={!night} onClick={() => setNight(false)}><Sun size={15} /> Day</button>
              <button type="button" aria-pressed={night} onClick={() => setNight(true)}><Moon size={14} /> Night</button>
            </div>
          </div>
          <div className="stage">
            <canvas ref={canvas} role="img" aria-label={`${view} preview of your ${typeName.toLowerCase()} blade sign${storefront ? ' on the ' + background.name.toLowerCase() + ' background' : ''}, ${night ? 'at night' : 'in daylight'}`} />
            {storefront && (preset.failed || (!scene && !thumbnail.image)) && <span className="scene-status" role="status">
              {preset.failed ? 'Background unavailable. Choose another scene.' : 'Loading background…'}
            </span>}
            <button className="expand" type="button" onClick={expand} title="Toggle fullscreen" aria-label="Toggle fullscreen"><Maximize2 size={17} /></button>
          </div>
          <BackgroundPicker background={background} selectBackground={selectBackground} />
          <div className="preview-footer">
            <div className="view-switch" aria-label="Preview angle">
              {views.map(angle => <button key={angle} type="button" aria-pressed={angle === view} onClick={() => setView(angle)}>{angle}</button>)}
            </div>
            <span className="size-tag"><Box size={15} /> {sizeLabel(design)}</span>
          </div>
          <div className="preview-meta"><span>{typeName} <i /> {design.material} <i /> {design.light}</span><span>{saved ? 'Saved on this device' : 'Local storage unavailable'}</span></div>
        </section>
        <section className="editor-card" aria-label="Sign configuration" ref={panel}>
          <nav className="tabs" aria-label="Design steps">
            {tabs.map((item, index) => {
              const Icon = [Settings2, PenTool, Check][index];
              return <button key={item} type="button" aria-current={item === tab ? 'step' : undefined} onClick={() => selectTab(item)}><Icon size={15} />{item}</button>;
            })}
          </nav>
          <div className="panel-body">
            {tab === 'Construction' && <Build design={design} update={update} openArtwork={() => selectTab('Artwork')} />}
            {tab === 'Artwork' && <Artwork design={design} update={update} chooseView={setView} openReview={() => selectTab('Review')} />}
            {tab === 'Review' && <Review design={design} update={update} typeName={typeName} />}
          </div>
        </section>
      </div>
    </main>
    <PricePopup cents={priceCents} />
    <dialog ref={dialog} className="reset-dialog">
      <form method="dialog">
        <button className="dismiss" aria-label="Close reset dialog"><X size={18} /></button>
        <h2>Reset this design?</h2>
        <p>Your changes and uploaded artwork will be cleared from this device.</p>
        <div><button className="button">Cancel</button><button className="button primary" type="button" onClick={reset}>Reset design</button></div>
      </form>
    </dialog>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);

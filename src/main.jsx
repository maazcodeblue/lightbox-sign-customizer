import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, Check, Circle, Columns2, FlipHorizontal2, ImagePlus, Layers, Maximize,
  Minus, Moon, Move, PanelRight, Plus, RectangleHorizontal, RotateCcw, Save, Shapes, Square, Sun, X,
} from 'lucide-react';
import { createMockupPng, createDimensionPng } from './mockup-export.js';
import { readDesignDraft, writeDesignDraft } from './design-draft.js';
import { getLightboxPrice } from './pricing.js';
import { scenes, getScene } from './scenes.js';
import { customShapeDimensions, presetDimensions, presetWidths, readCustomDimensions, readCustomWidth, validDimension } from './dimensions.js';
import { activeCutout, traceLogo, tracedLogo } from './logo-shape.js';
import { looksLikePhoto, cropImage, suggestBackdrop } from './logo-crop.js';
import './styles.css';

const lightboxTypes = [
  { id: 'standard', name: 'Standard', note: 'Single sided', icon: Square },
  { id: 'custom', name: 'Custom shaped', note: 'Cut to your logo', icon: Shapes },
  { id: 'double', name: 'Double sided', note: 'Lit on both faces', icon: Layers },
];

const shapes = [
  { id: 'round', name: 'Round', icon: Circle },
  { id: 'rectangle', name: 'Rectangle', icon: RectangleHorizontal },
  { id: 'square', name: 'Square', icon: Square },
];

const finishes = [
  { id: 'black', name: 'Matte Black', color: '#242321' },
  { id: 'silver', name: 'Brushed Silver', color: '#bdbab1' },
  { id: 'bronze', name: 'Warm Bronze', color: '#966447' },
];

const temperatures = [
  { kelvin: 2700, name: 'Warm', face: '#ffe1a1', glow: '250, 162, 68' },
  { kelvin: 4000, name: 'Neutral', face: '#fff4d9', glow: '255, 218, 155' },
  { kelvin: 6500, name: 'Bright white', face: '#ffffff', glow: '225, 240, 255' },
];

const letteringFonts = [
  { id: 'classic', name: 'Classic', family: 'Georgia, serif', style: 'italic', weight: 400 },
  { id: 'elegant', name: 'Elegant', family: "'Playfair Display', Georgia, serif", style: 'italic', weight: 600 },
  { id: 'script', name: 'Script', family: "'Pacifico', cursive", style: 'normal', weight: 400 },
  { id: 'hand', name: 'Handwritten', family: "'Dancing Script', cursive", style: 'normal', weight: 700 },
  { id: 'retro', name: 'Retro', family: "'Lobster', cursive", style: 'normal', weight: 400 },
  { id: 'bold', name: 'Bold Sans', family: "'Archivo Black', 'Archivo', sans-serif", style: 'normal', weight: 400 },
  { id: 'condensed', name: 'Condensed', family: "'Bebas Neue', Impact, sans-serif", style: 'normal', weight: 400 },
  { id: 'modern', name: 'Modern', family: "'Montserrat', 'Archivo', sans-serif", style: 'normal', weight: 700 },
];

const steps = ['Build', 'Details'];
const initialDesign = {
  type: 'standard', shape: 'rectangle', width: 24, height: 16, finish: 'black',
  artwork: null, artworkName: '', artworkFit: 'contain', cutout: null, backCutout: null, faceBackdrop: 'auto', artBackdrop: 'light',
  backMode: 'same', backArtwork: null, backArtworkName: '',
  title: 'Daybreak', caption: 'COFFEE COMPANY', ink: '#442c1f', font: 'classic',
  kelvin: 6500, brightness: 100,
};

function Choice({ selected, children, className = '', ...props }) {
  return <button type="button" className={'choice ' + className} aria-pressed={selected} {...props}>{children}</button>;
}

// White or black face behind the artwork: chosen by the customer, or automatically from the logo's colours.
const darkFace = design => (design.faceBackdrop === 'dark' || (design.faceBackdrop !== 'light' && design.artBackdrop === 'dark'));

const isRound = design => design.type !== 'custom' && design.shape === 'round';

function typeLabel(design) {
  const shape = shapes.find(({ id }) => id === design.shape).name;
  if (design.type === 'custom') return 'Custom shaped';
  return design.type === 'double' ? 'Double sided / ' + shape : shape;
}

// Standard and double sided use preset widths; custom signs take the typed width and derive the height from the logo.
function sizeFor(design, width) {
  if (design.type !== 'custom') return presetDimensions(design.shape, width);
  const cutout = activeCutout(design);
  return cutout ? customShapeDimensions(width, cutout.ratio) : presetDimensions('rectangle', width);
}

function readSizeDraft(design, draft) {
  return design.type === 'custom' ? readCustomWidth(draft, design.width / design.height) : readCustomDimensions(design.shape, draft);
}

function SignArtwork({ design, facing = 'front' }) {
  const cutout = activeCutout(design);
  const back = design.type === 'double' && facing === 'back' && design.backMode === 'custom' && design.backArtwork;
  if (cutout) return <img className="uploaded-art cutout-art" src={cutout.art} alt="Logo cut to shape" />;
  const logo = back ? tracedLogo(design, design.backArtwork, design.backCutout) : tracedLogo(design);
  if (logo) return <img className="uploaded-art traced" src={logo} alt={back ? 'Back side logo' : 'Logo printed on the lightbox'} />;
  if (back || design.artwork) {
    return <img className={'uploaded-art ' + design.artworkFit} src={back || design.artwork} alt={back ? 'Back side artwork' : 'Uploaded sign artwork'} />;
  }

  const font = letteringFonts.find(({ id }) => id === design.font) || letteringFonts[0];
  return <div className="sample-art" style={{ color: design.ink }}>
    <div className="art-label"><span /> EST. 2018 <span /></div>
    <div className="sample-sun"><Sun size="100%" strokeWidth={1.25} /></div>
    <div className="art-title" style={{ fontSize: Math.min(16, 132 / Math.max(1, design.title.length)) + 'cqi', fontFamily: font.family, fontStyle: font.style, fontWeight: font.weight }}>{design.title}</div>
    <div className="art-caption">{design.caption}</div>
  </div>;
}

const centered = { x: 50, y: 50 };

function clampPlacement(value) {
  return Math.max(8, Math.min(92, value));
}

const cabinetDepth = 3;

function SideProfile({ height, size, zoom, double }) {
  return <div className="side-stage" role="img" aria-label={'Side view showing an illustrative ' + cabinetDepth + ' inch cabinet depth'}>
    <div className="side-assembly" style={{
      '--cabinet-height': Math.min(74, 50 * size * zoom / 100) + 'cqh',
      '--depth-ratio': cabinetDepth / height,
    }}>
      <span className="side-wall" />
      <span className={'side-cabinet' + (double ? ' double' : '')} />
      <span className="side-wall-label">Wall</span>
      <span className="side-dimension">{cabinetDepth}{'\u2033'}</span>
    </div>
    <span className="side-note">Illustrative cabinet depth</span>
  </div>;
}

function PreviewPane({ design, night, zoom, scene, position, setPosition, label, previewRef, side = false, comparisonSize, facing = 'front' }) {
  const drag = useRef(null);
  const placementHelp = useId();
  const movable = Boolean(scene && setPosition && !side);

  function startDrag(event) {
    if (event.button !== 0 || drag.current) return;
    const plane = event.currentTarget.parentElement;
    const { width, height } = plane.getBoundingClientRect();
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, width, height, position };
    plane.setPointerCapture(event.pointerId);
  }

  function moveSign(event) {
    const start = drag.current;
    if (!start || event.pointerId !== start.pointer) return;
    setPosition({
      x: clampPlacement(start.position.x + 100 * (event.clientX - start.x) / start.width),
      y: clampPlacement(start.position.y + 100 * (event.clientY - start.y) / start.height),
    });
  }

  function endDrag(event) {
    if (event.pointerId === drag.current?.pointer) drag.current = null;
  }

  function nudgeSign(event) {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const amount = event.shiftKey ? 5 : 1;
    setPosition(previous => ({
      x: clampPlacement(previous.x + direction[0] * amount),
      y: clampPlacement(previous.y + direction[1] * amount),
    }));
  }

  const light = temperatures.find(({ kelvin }) => kelvin === design.kelvin);
  const finish = finishes.find(({ id }) => id === design.finish);
  const cutout = activeCutout(design);
  const ratio = design.width / design.height;
  const size = Math.min(1.4, Math.sqrt(Math.max(design.width, design.height) / 24));
  const width = comparisonSize ? (scene ? 54 : 69) * design.width / comparisonSize : (scene ? 32 : 51) * size;
  const height = comparisonSize ? (scene ? 62 : 73) * design.height / comparisonSize : (scene ? 43 : 68) * size;
  return <div ref={previewRef} className={'preview-pane ' + (night ? 'night' : 'day')}
    role={label ? 'group' : undefined} aria-label={label} style={{
      '--face': light.face, '--glow': light.glow, '--power': design.brightness / 100,
      '--frame': finish.color,
    }}>
    <div className="wall" />
    {label && <div className="pane-label">{label}</div>}
    {movable && <p className="sr-only" id={placementHelp}>Use the arrow keys to move the lightbox. Hold Shift to move farther.</p>}
    <div className={'sign-area' + (scene ? ' with-photo' : '') + (side ? ' hidden-front' : '')} inert={side || undefined}>
      <div className="placement-plane" style={scene ? { '--photo-ratio': scene.ratio } : undefined}
        onPointerMove={movable ? moveSign : undefined} onPointerUp={movable ? endDrag : undefined}
        onPointerCancel={movable ? endDrag : undefined} onLostPointerCapture={movable ? endDrag : undefined}>
        {scene && <img className="scene-photo" src={scene.source} alt="" draggable={false} />}
        <div className={'sign-fit' + (scene?.hang ? ' hung' : '')} style={{
          ...(scene?.hang && { '--chain-l': scene.hang.left + '%', '--chain-r': scene.hang.right + '%' }),
          '--ratio': ratio, '--width': width + 'cqw', '--height': height + 'cqh', '--zoom': zoom / 100,
          '--sign-x': position.x + '%', '--sign-y': position.y + '%',
        }} {...(movable && {
          tabIndex: 0, role: 'group', 'aria-label': 'Position lightbox', 'aria-describedby': placementHelp,
          onPointerDown: startDrag, onKeyDown: nudgeSign,
        })}>
          <div className={'lightbox ' + (cutout ? 'custom' : design.shape) + (design.type === 'double' ? ' double' : '')}
            style={cutout ? { '--frame-mask': 'url(' + cutout.frame + ')', '--face-mask': 'url(' + cutout.face + ')' } : undefined}>
            {cutout && <span className="cutout-frame" />}
            <div className={'face' + (darkFace(design) ? ' dark-face' : '')}><SignArtwork design={design} facing={facing} /></div>
          </div>
        </div>
      </div>
    </div>
    {side && <SideProfile height={design.height} size={size} zoom={zoom} double={design.type === 'double'} />}
  </div>;
}

const previewModes = [
  { id: 'day', text: 'Day', icon: Sun },
  { id: 'night', text: 'Night', icon: Moon },
  { id: 'compare', text: 'Compare', icon: Columns2 },
];

function Preview({ design, mode, setMode, zoom, setZoom, scene, position, setPosition, side, setSide, facing, setFacing, onExpand, maximized, previewRef }) {
  const comparison = mode === 'compare';
  const light = temperatures.find(({ kelvin }) => kelvin === design.kelvin);
  const minZoom = scene ? 20 : 60;
  const maxZoom = scene ? 200 : 140;
  const dimensions = isRound(design) ? design.width + '\u2033 DIA' : formatDesignSize(design);
  const pane = { design, zoom, scene, position, setPosition, side, facing };
  const double = design.type === 'double';

  return <section className={'preview ' + mode} aria-label="Live lightbox preview">
    <div className="preview-top">
      <div className="live"><i /> LIVE PREVIEW</div>
      <div className="modes" role="group" aria-label="Preview environment">
        {previewModes.map(({ id, text, icon: Icon }) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}><Icon size={15} /> {text}</button>)}
      </div>
    </div>
    <div className={'preview-views' + (comparison ? ' side-by-side' : '')}>
      {comparison && <PreviewPane key="day" {...pane} night={false} label="Day" />}
      <PreviewPane key="primary" {...pane} night={mode !== 'day'} label={comparison ? 'Night' : undefined} previewRef={previewRef} />
    </div>
    <div className="preview-bottom">
      <div className="preview-meta">{dimensions}{double && !side && <><span />{facing === 'back' ? 'Back face' : 'Front face'}</>}</div>
      <div className="preview-actions">
        <button type="button" aria-label="Zoom out" disabled={zoom <= minZoom} onClick={() => setZoom(Math.max(minZoom, zoom - 10))}><Minus size={16} /></button>
        <button type="button" className="zoom-value" aria-label="Reset zoom" onClick={() => setZoom(100)}>{zoom}%</button>
        <button type="button" aria-label="Zoom in" disabled={zoom >= maxZoom} onClick={() => setZoom(Math.min(maxZoom, zoom + 10))}><Plus size={16} /></button>
        {double && <button type="button" className="side-toggle" aria-label="Flip to other face" aria-pressed={facing === 'back'} title="Flip between front and back faces" onClick={() => setFacing(facing === 'back' ? 'front' : 'back')}>
          <FlipHorizontal2 size={15} /> <span>{facing === 'back' ? 'Back' : 'Front'}</span>
        </button>}
        <button type="button" className="side-toggle" aria-label="Side view" aria-pressed={side} title={side ? 'Show front view' : 'Show side view'} onClick={() => setSide(!side)}>
          <PanelRight size={15} /> <span>Side</span>
        </button>
        <button type="button" className="expand" aria-label={maximized ? 'Close expanded preview' : 'Expand preview'} onClick={onExpand}>{maximized ? <X size={16} /> : <Maximize size={16} />}</button>
      </div>
    </div>
  </section>;
}

function dimensionDraft({ width, height }) {
  return { width: String(width), height: String(height) };
}

function CustomSizeFields({ shape, draft, onChange, invalid }) {
  const linked = shape === 'square';
  const fields = shape === 'round' ? [['width', 'Diameter']] : shape === 'custom' ? [['width', 'Width']] : [['width', 'Width'], ['height', 'Height']];
  const description = invalid ? 'custom-size-error' : linked ? 'linked-dimensions' : undefined;
  return <>
    <div className="dimension-fields">
      {fields.map(([dimension, label]) => {
        return <label className="input-label" key={dimension}>
          {label} (in)
          <input type="number" step="any" inputMode="decimal" value={draft[dimension]}
            aria-invalid={!validDimension(Number(draft[dimension])) || undefined}
            aria-describedby={description}
            onChange={event => onChange(dimension, event.target.value)} />
        </label>;
      })}
    </div>
    {linked && <p className="field-hint" id="linked-dimensions">Width and height stay equal for this shape.</p>}
    {invalid && <p className="error" id="custom-size-error" role="status">Enter positive dimensions in inches.</p>}
  </>;
}

function LetteringStyle({ design, update }) {
  const inkName = (inkColors.find(c => c.value.toLowerCase() === design.ink.toLowerCase()) || { name: 'Custom' }).name;
  return <fieldset>
    <legend>Text style</legend>
    <div className="ink-head first"><span>Font</span><em>{(letteringFonts.find(({ id }) => id === design.font) || letteringFonts[0]).name}</em></div>
    <div className="font-grid" role="group" aria-label="Font">
      {letteringFonts.map(({ id, name, family, style, weight }) => <button key={id} type="button" className="font-chip" aria-pressed={design.font === id} onClick={() => update({ font: id })}>
        <span style={{ fontFamily: family, fontStyle: style, fontWeight: weight }}>Aa</span><small>{name}</small>
      </button>)}
    </div>
      <div className="ink-head"><span>Ink color</span><em>{inkName}</em></div>
      <div className="swatch-row" role="group" aria-label="Ink color">
        {inkColors.map(({ name, value }) => <button key={value} type="button" title={name} aria-label={name}
          aria-pressed={design.ink.toLowerCase() === value.toLowerCase()}
          className="ink-swatch" style={{ '--c': value }} onClick={() => update({ ink: value })} />)}
        <label className="ink-swatch custom" title="Custom color" aria-label="Custom color">
          <input type="color" value={design.ink} onChange={event => update({ ink: event.target.value })} />
        </label>
      </div>
  </fieldset>;
}

function BuildControls({ design, update, sizeDraft, setSizeDraft, invalidSize, trace }) {
  const custom = design.type === 'custom';
  const longest = Math.max(design.width, design.height);

  function changeType(type) {
    if (type === design.type) return;
    const next = { ...design, type };
    const dimensions = type === 'custom' ? sizeFor(next, design.width)
      : design.type === 'custom' ? presetDimensions(design.shape, design.width)
      : { width: design.width, height: design.height };
    if (type === 'custom') setSizeDraft({ width: String(design.width) });
    else if (design.type === 'custom') setSizeDraft(presetWidths.includes(design.width) ? null : dimensionDraft(dimensions));
    update({ type, ...dimensions });
  }

  function selectPreset(size) {
    setSizeDraft(null);
    update(sizeFor(design, size));
  }

  function changeDimension(key, value) {
    const draft = custom ? { width: value } : design.shape === 'rectangle' ? { ...sizeDraft, [key]: value } : { width: value, height: value };
    setSizeDraft(draft);
    const dimensions = readSizeDraft(design, draft);
    if (dimensions) update(dimensions);
  }

  return <>
    <fieldset>
      <legend>Lightbox type</legend>
      <div className="type-options">
        {lightboxTypes.map(({ id, name, note, icon: Icon }) => <Choice key={id} selected={design.type === id} onClick={() => changeType(id)}>
          <Icon size={22} strokeWidth={1.5} /> <strong>{name}</strong><small>{note}</small>
        </Choice>)}
      </div>
    </fieldset>
    <LogoUpload design={design} update={update} trace={trace} />
    {custom ? <fieldset>
      <legend>Size <span className="unit-label">INCHES</span></legend>
      <CustomSizeFields shape="custom" draft={sizeDraft ?? { width: String(design.width) }} onChange={changeDimension} invalid={invalidSize} />
      <p className="field-hint">{invalidSize ? '' : 'Height follows your logo: ' + design.height + '\u2033 (' + formatDesignSize(design) + ').'}</p>
    </fieldset> : <fieldset>
      <legend>Size <span className="unit-label">INCHES</span></legend>
      <div className="size-options size-selector">
        {presetWidths.map(size => <Choice key={size} selected={!sizeDraft && longest === size} onClick={() => selectPreset(size)}>
          {size}{'\u2033'}
        </Choice>)}
        <Choice selected={Boolean(sizeDraft)} onClick={() => { if (!sizeDraft) setSizeDraft(dimensionDraft(design)); }}>Custom</Choice>
      </div>
      {sizeDraft
        ? <CustomSizeFields shape={design.shape} draft={sizeDraft} onChange={changeDimension} invalid={invalidSize} />
        : <p className="field-hint">{isRound(design) ? 'Measured across the diameter.' : formatDesignSize(design)}</p>}
    </fieldset>}
  </>;
}

function useImageUpload(onImage) {
  const [error, setError] = useState('');
  const pending = useRef(0);
  useEffect(() => () => { ++pending.current; }, []);
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const request = ++pending.current;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      setError('Choose a PNG, JPG or WebP file up to 8 MB.');
      return;
    }

    try {
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = source;
      await image.decode();
      if (pending.current === request) onImage({ source, name: file.name, ratio: image.naturalWidth / image.naturalHeight });
    } catch {
      if (pending.current === request) setError('This image could not be opened. Try a different file.');
    }
  }

  function cancel() {
    ++pending.current;
    setError('');
  }

  return { error, upload, cancel };
}

function TraceStatus({ trace }) {
  if (trace.state === 'working') return <p className="field-hint" role="status">Reading your logo and tracing its outline...</p>;
  if (trace.state === 'error') return <p className="error" role="alert">We could not trace this logo. Try a PNG with a transparent background.</p>;
  if (trace.note) return <p className="field-hint" role="status">{trace.note}</p>;
  return null;
}

// Page 1: upload the logo. On a custom-shaped lightbox it is read and traced into the lightbox outline.
function LogoUpload({ design, update, trace }) {
  const custom = design.type === 'custom';
  const [cropping, setCropping] = useState(null);
  const { error, upload, cancel } = useImageUpload(async ({ source, name }) => {
    // A storefront or other photo: let the customer pick out just the logo before it is read.
    const photo = await looksLikePhoto(source).catch(() => false);
    if (photo) setCropping({ source, name });
    else update({ artwork: source, artworkName: name, cutout: null });
  });
  return <fieldset>
    {cropping && <LogoCropDialog source={cropping.source}
      onCancel={() => setCropping(null)}
      onUseWhole={() => { update({ artwork: cropping.source, artworkName: cropping.name, cutout: null }); setCropping(null); }}
      onDone={cropped => { update({ artwork: cropped, artworkName: cropping.name.replace(/\.[^.]+$/, '') + ' (logo)', cutout: null }); setCropping(null); }} />}
    <legend>{custom ? 'Upload your logo' : 'Upload artwork'}</legend>
    <label className="upload">
      <ImagePlus size={20} />
      <span><strong>{design.artworkName || (custom ? 'Choose your logo' : 'Choose an image')}</strong><small>{custom ? 'Best: PNG with transparent background, or a logo on a plain background' : 'PNG, JPG or WebP up to 8 MB'}</small></span>
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
    </label>
    {error && <p className="error" role="alert">{error}</p>}
    <TraceStatus trace={trace} />
    {design.artwork && <div className="backdrop-choice" role="group" aria-label="Face background">
      <span className="field-hint">Face background{design.faceBackdrop === 'auto' ? ' (auto: ' + (darkFace(design) ? 'black' : 'white') + ')' : ''}</span>
      <div className="choice-row">
        {[['auto', 'Auto'], ['light', 'White'], ['dark', 'Black']].map(([id, text]) => <Choice key={id} selected={design.faceBackdrop === id} onClick={() => update({ faceBackdrop: id })}>{text}</Choice>)}
      </div>
    </div>}
    {design.artwork && <button className="text-button remove" onClick={() => { cancel(); update({ artwork: null, artworkName: '', cutout: null }); }}>Remove {custom ? 'logo' : 'image'}</button>}
  </fieldset>;
}

// Shown for photos: drag a box around the logo and only that part is used.
function LogoCropDialog({ source, onDone, onUseWhole, onCancel }) {
  const dialog = useRef(null);
  const frame = useRef(null);
  const start = useRef(null);
  const [box, setBox] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dialog.current?.showModal(); }, []);

  const point = event => {
    const rect = frame.current.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)), y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)) };
  };
  const down = event => { event.currentTarget.setPointerCapture(event.pointerId); start.current = point(event); setBox({ x: start.current.x, y: start.current.y, width: 0, height: 0 }); };
  const move = event => {
    if (!start.current) return;
    const now = point(event);
    setBox({ x: Math.min(start.current.x, now.x), y: Math.min(start.current.y, now.y), width: Math.abs(now.x - start.current.x), height: Math.abs(now.y - start.current.y) });
  };
  const up = () => { start.current = null; };
  const ready = box && box.width > .02 && box.height > .02;

  async function apply() {
    setBusy(true);
    try { onDone(await cropImage(source, box)); } finally { setBusy(false); }
  }

  return <dialog className="mockup-dialog crop-dialog" ref={dialog} aria-labelledby="crop-title" onCancel={onCancel} onClose={onCancel}>
    <div className="review-content">
      <h2 id="crop-title">Select your logo</h2>
      <p className="control-description">This looks like a photo. Drag a box around just the logo and only that part will be used for the lightbox.</p>
      <div className="crop-frame" ref={frame} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img src={source} alt="Uploaded photo" draggable={false} />
        {box && <div className="crop-box" style={{ left: box.x * 100 + '%', top: box.y * 100 + '%', width: box.width * 100 + '%', height: box.height * 100 + '%' }} />}
      </div>
      <div className="crop-actions">
        <button className="primary" onClick={apply} disabled={!ready || busy}>{busy ? 'Cropping...' : 'Use selected logo'}</button>
        <button className="text-button" onClick={onUseWhole}>Use the whole image</button>
        <button className="text-button" onClick={() => dialog.current.close()}>Cancel</button>
      </div>
    </div>
  </dialog>;
}

function ArtworkControls({ design, update }) {
  const custom = design.type === 'custom';
  const back = useImageUpload(({ source, name }) => update({ backArtwork: source, backArtworkName: name, backMode: 'custom', backCutout: null }));

  return <>
    {design.type === 'double' && <fieldset>
      <legend>Back face</legend>
      <div className="size-options">
        <Choice selected={design.backMode === 'same'} onClick={() => update({ backMode: 'same' })}>Same as front</Choice>
        <Choice selected={design.backMode === 'custom'} onClick={() => update({ backMode: 'custom' })}>Different artwork</Choice>
      </div>
      {design.backMode === 'custom' && <>
        <label className="upload back-upload">
          <ImagePlus size={20} />
          <span><strong>{design.backArtworkName || 'Choose back artwork'}</strong><small>PNG, JPG or WebP up to 8 MB</small></span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={back.upload} />
        </label>
        {back.error && <p className="error" role="alert">{back.error}</p>}
      </>}
    </fieldset>}
    {design.artwork && !custom && !tracedLogo(design) && <fieldset>
      <legend>Image fit</legend>
      <div className="size-options">
        <Choice selected={design.artworkFit === 'contain'} onClick={() => update({ artworkFit: 'contain' })}>Fit</Choice>
        <Choice selected={design.artworkFit === 'cover'} onClick={() => update({ artworkFit: 'cover' })}>Fill</Choice>
      </div>
    </fieldset>}
    {!design.artwork && <>
      <fieldset>
        <legend>Sign lettering</legend>
        <label className="input-label">Main text<input value={design.title} maxLength={24} onChange={event => update({ title: event.target.value })} /></label>
        <label className="input-label">Small text<input value={design.caption} maxLength={30} onChange={event => update({ caption: event.target.value })} /></label>
      </fieldset>
      <LetteringStyle design={design} update={update} />
    </>}
    {design.artwork && design.type !== 'double' && <p className="field-hint">{custom ? 'Your logo sets the shape of the lightbox.' : 'Your logo is printed on the lightbox face. Review your design when you are happy.'}</p>}
  </>;
}

const inkColors = [
  { name: 'Espresso', value: '#442c1f' },
  { name: 'Hot Pink', value: '#ff2bb8' }, { name: 'Ice Blue', value: '#4fc3ff' }, { name: 'Red', value: '#ff3b3b' },
  { name: 'Violet', value: '#a855f7' }, { name: 'Amber', value: '#ffc83d' }, { name: 'Green', value: '#3dff6a' },
  { name: 'Teal', value: '#2de2c0' }, { name: 'Blue', value: '#3d63ff' }, { name: 'Orange', value: '#ff8a2b' },
  { name: 'Warm White', value: '#ffe2b8' }, { name: 'White', value: '#f4f8ff' }, { name: 'Black', value: '#1a1a1a' }
];

function SceneDialogContent({ scene, onImage, onStudio, onClose }) {
  const { error, upload } = useImageUpload(onImage);

  return <div className="review-content">
    <button className="close" aria-label="Close wall preview settings" onClick={onClose}><X size={20} /></button>
    <h2 id="scene-title">See it on your wall</h2>
    <p className="control-description">Choose a front-facing photo of your storefront or room so you can see where the lightbox will sit.</p>
    <label className="upload">
      <ImagePlus size={20} />
      <span><strong>{scene ? 'Replace photo' : 'Choose a wall photo'}</strong><small>PNG, JPG or WebP up to 8 MB</small></span>
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
    </label>
    {error && <p className="error" role="alert">{error}</p>}
    {scene && <button className="text-button remove" onClick={onStudio}><RotateCcw size={14} /> Return to studio wall</button>}
  </div>;
}

function formatDesignSize(design) {
  return isRound(design)
    ? design.width + '\u2033 diameter'
    : design.width + '\u2033 \u00d7 ' + design.height + '\u2033';
}

function MockupDialog({ dialog, preview, design, mode }) {
  const [comparison, setComparison] = useState(mode === 'compare');
  const [layout, setLayout] = useState('scene');
  const night = mode !== 'day';
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setMessage('');
    setFailed(false);
    try {
      if (layout !== 'scene') {
        const drawing = await createDimensionPng(preview.current, { design, multiple: layout === 'sizes' });
        downloadFile(drawing, 'signmakerz-lightbox-dimensions' + (layout === 'sizes' ? '-3-sizes' : '') + '.png');
        setMessage('PNG ready.');
        return;
      }
      const png = await createMockupPng(preview.current, {
        design, night, comparison, sizeLabel: formatDesignSize(design),
        shapeLabel: typeLabel(design),
        finish: finishes.find(({ id }) => id === design.finish),
        light: temperatures.find(({ kelvin }) => kelvin === design.kelvin),
      });
      const mode = comparison ? 'day-and-night' : (night ? 'night' : 'day');
      downloadFile(png, 'signmakerz-lightbox-' + mode + '.png');
      setMessage('PNG ready.');
    } catch {
      setFailed(true);
      setMessage('The mockup could not be exported. Try downloading again.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog className="mockup-dialog" ref={dialog} aria-labelledby="mockup-title"
    onClose={() => setMessage('')}
    onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
    <div className="review-content">
      <button className="close" aria-label="Close export options" onClick={() => dialog.current.close()}><X size={20} /></button>
      <h2 id="mockup-title">Download your mockup</h2>
      <p className="control-description">Save a front-view PNG with your artwork, preview scene and lightbox specifications.</p>
      <fieldset>
        <legend>Views to include</legend>
        <div className="mockup-options">
          <label>
            <input type="radio" name="mockup-layout" checked={layout === 'scene' && !comparison} onChange={() => { setLayout('scene'); setComparison(false); setMessage(''); }} disabled={busy} />
            <span><strong>Single view</strong><small>{night ? 'Night' : 'Day'} preview</small></span>
          </label>
          <label>
            <input type="radio" name="mockup-layout" checked={layout === 'scene' && comparison} onChange={() => { setLayout('scene'); setComparison(true); setMessage(''); }} disabled={busy} />
            <span><strong>Day and night</strong><small>Both views side by side</small></span>
          </label>
          <label>
            <input type="radio" name="mockup-layout" checked={layout === 'dimensions'} onChange={() => { setLayout('dimensions'); setMessage(''); }} disabled={busy} />
            <span><strong>Dimension drawing</strong><small>Flat grey board with sizes in inches</small></span>
          </label>
          <label>
            <input type="radio" name="mockup-layout" checked={layout === 'sizes'} onChange={() => { setLayout('sizes'); setMessage(''); }} disabled={busy} />
            <span><strong>Dimension drawing, 3 sizes</strong><small>Small, medium and full size together</small></span>
          </label>
        </div>
      </fieldset>
      <button className="primary mockup-download" onClick={download} disabled={busy}>
        {busy ? 'Creating PNG...' : 'Download PNG'} <ArrowDownToLine size={17} />
      </button>
      {message && <p className={failed ? 'error' : 'download-status'} role={failed ? 'alert' : 'status'}>{message}</p>}
    </div>
  </dialog>;
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadDesign(design) {
  const blob = new Blob([JSON.stringify({ ...design, cutout: design.cutout && { mode: design.cutout.mode, ratio: design.cutout.ratio, fill: design.cutout.fill }, units: 'inches' }, null, 2)], { type: 'application/json' });
  downloadFile(blob, 'signmakerz-lightbox-design.json');
}

function usePriceEstimate(design) {
  const { type, shape, width, height, finish } = design;
  const fill = activeCutout(design)?.fill ?? 1;
  const selection = useMemo(() => ({ type, shape, width, height, finish, fill }), [type, shape, width, height, finish, fill]);
  const [quote, setQuote] = useState(null);

  useEffect(() => {
    let active = true;
    getLightboxPrice(selection).then(({ amountInCents, currency }) => {
      if (!active) return;
      const money = new Intl.NumberFormat('en-US', { style: 'currency', currency });
      setQuote({ selection, display: money.format(amountInCents / 100) });
    }).catch(() => {
      if (active) setQuote({ selection, display: 'Price unavailable' });
    });

    return () => { active = false; };
  }, [selection]);

  return quote?.selection === selection ? quote.display : 'Calculating...';
}

function DesignComparisonCard({ design, title, scene, position, night, comparisonSize }) {
  const price = usePriceEstimate(design);

  return <section className="design-compare-card" aria-label={title}>
    <div className="compare-card-title"><h3>{title}</h3><span role="status">{price}</span></div>
    <PreviewPane design={design} scene={scene} position={position} night={night} zoom={100} comparisonSize={comparisonSize} />
    <p>{typeLabel(design)} / {formatDesignSize(design)}</p>
  </section>;
}

function DesignComparisonDialog({ dialog, open, onClose, reference, design, scene, position, night, onReplace }) {
  const comparisonSize = reference && Math.max(reference.width, reference.height, design.width, design.height);
  return <dialog className="design-compare-dialog" ref={dialog} aria-labelledby="compare-design-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
    {open && reference && <div className="review-content">
      <button className="close" aria-label="Close design comparison" onClick={() => dialog.current.close()}><X size={20} /></button>
      <h2 id="compare-design-title">Compare designs</h2>
      <p className="control-description">{night ? 'Night' : 'Day'} previews with estimated prices in USD.</p>
      <div className="design-compare-grid">
        <DesignComparisonCard design={reference} title="Design A" scene={scene} position={position} night={night} comparisonSize={comparisonSize} />
        <DesignComparisonCard design={design} title="Design B (current)" scene={scene} position={position} night={night} comparisonSize={comparisonSize} />
      </div>
      <button type="button" className="text-button compare-replace" onClick={onReplace}><RotateCcw size={14} /> Replace Design A with current design</button>
    </div>}
  </dialog>;
}

function BackgroundPicker({ scene, custom, onStudio, onPreset, onCustom }) {
  const active = scene ? (scene.preset ? scene.id : 'custom') : 'studio';
  const label = scene ? scene.name || 'Your photo' : 'Studio brick';
  return <section className="bg-picker" aria-label="Preview background">
    <div className="bg-head"><span>Background</span><em>{label}</em></div>
    <div className="bg-row" role="group" aria-label="Choose a background">
      <button type="button" className="bg-chip" aria-pressed={active === 'studio'} onClick={onStudio}>
        <span className="bg-thumb studio" /><small>Studio</small>
      </button>
      {scenes.map(({ id, name }) => <button key={id} type="button" className="bg-chip" aria-pressed={active === id} onClick={() => onPreset(id)}>
        <img className="bg-thumb" src={getScene(id).source} alt="" loading="lazy" draggable={false} /><small>{name}</small>
      </button>)}
      <button type="button" className="bg-chip custom" aria-pressed={active === 'custom'} onClick={onCustom}>
        {custom ? <img className="bg-thumb" src={custom.source} alt="" draggable={false} /> : <span className="bg-thumb add"><ImagePlus size={18} /></span>}
        <small>{custom ? 'Your photo' : 'Custom'}</small>
      </button>
    </div>
    {scene?.credit && <p className="bg-credit">Photo: <a href={scene.credit.url} target="_blank" rel="noreferrer">{scene.credit.title}</a> by {scene.credit.author}, {scene.credit.license}</p>}
  </section>;
}

function PricePopup({ price, invalid }) {
  const amount = Number(price.replace(/[^0-9.]/g, ''));
  const previous = useRef(null);
  const [delta, setDelta] = useState(0);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (invalid || !price.includes('$') || !Number.isFinite(amount)) return;
    if (previous.current !== null && previous.current !== amount) {
      setDelta(amount - previous.current);
      setPulse(count => count + 1);
    }
    previous.current = amount;
  }, [amount, invalid, price]);

  useEffect(() => {
    if (!delta) return;
    const timer = setTimeout(() => setDelta(0), 2200);
    return () => clearTimeout(timer);
  }, [pulse, delta]);

  return <div className="price-pop" role="status" aria-live="polite">
    <span className="pop-label">Estimated price</span>
    <strong key={pulse} className="pop-total">{invalid ? 'Size required' : price}</strong>
    {delta !== 0 && <span key={'d' + pulse} className={'pop-delta ' + (delta > 0 ? 'up' : 'down')}>{delta > 0 ? '+' : '−'}${Math.abs(delta).toFixed(2)}</span>}
  </div>;
}

function App() {
  const [design, setDesign] = useState(initialDesign);
  const [sizeDraft, setSizeDraft] = useState(null);
  const invalidSize = Boolean(sizeDraft && !readSizeDraft(design, sizeDraft));
  const [trace, setTrace] = useState({ state: 'idle', note: '' });
  const [facing, setFacing] = useState('front');
  const latest = useRef(design);
  latest.current = design;
  const price = usePriceEstimate(design);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState('night');
  const [zoom, setZoom] = useState(100);
  const [resetKey, setResetKey] = useState(0);
  const [scene, setScene] = useState(null);
  const [customScene, setCustomScene] = useState(null);
  const [position, setPosition] = useState(centered);
  const [sceneOpen, setSceneOpen] = useState(false);
  const [side, setSide] = useState(false);
  const [reference, setReference] = useState(null);
  const [designComparisonOpen, setDesignComparisonOpen] = useState(false);
  const [savedDraft, setSavedDraft] = useState(null);
  const [draftBusy, setDraftBusy] = useState(true);
  const [editorStatus, setEditorStatus] = useState('');
  const compareDesigns = useRef(null);
  const sceneDialog = useRef(null);
  const expanded = useRef(null);
  const mockupDialog = useRef(null);
  const stage = useRef(null);
  const review = useRef(null);
  const panelHeading = useRef(null);
  const update = changes => setDesign(current => ({ ...current, ...changes }));
  const preview = { design, mode, setMode, zoom, setZoom, scene, position, setPosition, side, setSide, facing, setFacing };

  // Read the uploaded logo and trace its outline whenever a custom-shaped lightbox has a new logo.
  useEffect(() => {
    if (!design.artwork || design.cutout?.source === design.artwork) return;
    let active = true;
    setTrace({ state: 'working', note: '' });
    traceLogo(design.artwork).then(cutout => {
      if (!active) return;
      const current = latest.current;
      if (current.artwork !== cutout.source) return;
      // Only a custom-shaped lightbox takes its proportions from the logo; the width stays what the customer chose.
      const resize = current.type === 'custom' ? customShapeDimensions(current.width, cutout.ratio) : {};
      setDesign(latestDesign => ({ ...latestDesign, cutout, ...resize }));
      if (current.type === 'custom') setSizeDraft(draft => draft && { width: String(current.width) });
      setTrace({
        state: 'done',
        note: cutout.mode === 'rectangle' ? 'No clear outline found, so the image is shown as uploaded. For a true cut-out, use a PNG with a transparent background.' : '',
      });
    }).catch(() => { if (active) setTrace({ state: 'error', note: '' }); });
    return () => { active = false; };
  }, [design.artwork, design.cutout]);

  // Pick a white or black face from the logo's colours (the customer can override it).
  useEffect(() => {
    const source = activeCutout(design)?.art || tracedLogo(design) || design.artwork;
    if (!source) { setDesign(current => current.artBackdrop === 'light' ? current : { ...current, artBackdrop: 'light' }); return; }
    let active = true;
    suggestBackdrop(source).then(artBackdrop => {
      if (active) setDesign(current => current.artBackdrop === artBackdrop ? current : { ...current, artBackdrop });
    }).catch(() => {});
    return () => { active = false; };
  }, [design.artwork, design.cutout, design.type]);

  // The back face of a double-sided lightbox gets the same treatment.
  useEffect(() => {
    if (!design.backArtwork || design.backCutout?.source === design.backArtwork) return;
    let active = true;
    traceLogo(design.backArtwork).then(backCutout => {
      if (active && latest.current.backArtwork === backCutout.source) setDesign(current => ({ ...current, backCutout }));
    }).catch(() => {});
    return () => { active = false; };
  }, [design.backArtwork, design.backCutout]);

  // Switching to custom after the logo was already traced: size the sign to the logo's proportions.
  useEffect(() => {
    const cutout = activeCutout(design);
    if (!cutout || Math.abs(design.width / design.height - cutout.ratio) < 0.01) return;
    setDesign(current => ({ ...current, ...customShapeDimensions(current.width, cutout.ratio) }));
  }, [design.type, design.cutout]);

  useEffect(() => {
    let active = true;
    readDesignDraft().then(draft => {
      if (active) setSavedDraft(draft);
    }).catch(() => {
      if (active) setEditorStatus('Saved designs are unavailable in this browser.');
    }).finally(() => {
      if (active) setDraftBusy(false);
    });
    return () => { active = false; };
  }, []);

  async function saveDraft() {
    setDraftBusy(true);
    const snapshot = { design, sizeDraft, step, mode, zoom, scene, position, side, reference };
    try {
      await writeDesignDraft(snapshot);
      setSavedDraft(snapshot);
      setEditorStatus('Draft saved in this browser.');
    } catch {
      setEditorStatus('This browser could not save the draft.');
    } finally {
      setDraftBusy(false);
    }
  }

  function resumeDraft() {
    if (!savedDraft) return;
    setDesign({ ...initialDesign, ...savedDraft.design });
    setSizeDraft(savedDraft.sizeDraft);
    setStep(savedDraft.step);
    setMode(savedDraft.mode);
    setZoom(savedDraft.zoom);
    setScene(savedDraft.scene);
    if (savedDraft.scene && !savedDraft.scene.preset) setCustomScene(savedDraft.scene);
    setPosition(savedDraft.position);
    setSide(savedDraft.side);
    setReference(savedDraft.reference);
    setResetKey(key => key + 1);
    setEditorStatus('Saved draft restored.');
  }

  function rememberDesign() {
    setReference(design);
    setEditorStatus('Design A set. Edit the current design, then select Compare designs.');
  }

  function showScene(nextScene) {
    setScene(nextScene);
    setPosition(nextScene?.position ?? centered);
    setZoom(nextScene?.zoom ?? 100);
  }

  function changeScene(nextScene) {
    const custom = nextScene && { ...nextScene, name: 'Your photo' };
    if (custom) setCustomScene(custom);
    showScene(custom);
    sceneDialog.current.close();
  }

  function openCustom() {
    if (customScene) showScene(customScene);
    else { setSceneOpen(true); sceneDialog.current.showModal(); }
  }

  function reset() {
    setDesign(initialDesign);
    setSizeDraft(null);
    setTrace({ state: 'idle', note: '' });
    setFacing('front');
    setStep(0);
    setMode('night');
    setSide(false);
    setZoom(100);
    setResetKey(key => key + 1);
    setScene(null);
    setCustomScene(null);
    setPosition(centered);
    setEditorStatus('');
  }

  function goToStep(index) {
    setStep(index);
    panelHeading.current.focus();
  }

  return <>
    <main className="shell">
      <h1 className="sr-only">Lightbox customizer</h1>
      <div className="workspace">
        <div className="preview-column">
          <Preview {...preview} previewRef={stage} onExpand={() => expanded.current.showModal()} />
          <BackgroundPicker scene={scene} custom={customScene} onStudio={() => showScene(null)} onPreset={id => showScene(getScene(id))} onCustom={openCustom} />
          <section className="scene-bar" aria-label="On your wall">
            <span className="scene-icon">{scene ? <Move size={18} /> : <ImagePlus size={18} />}</span>
            <div className="scene-copy">
              <strong>Position</strong>
              <p>{scene ? (side ? 'Switch to the front view to position your sign.' : 'Drag to position. Use zoom to adjust the size.') : 'Pick a background above or upload a photo of your space.'}</p>
            </div>
            {scene && <button className="scene-center" onClick={() => setPosition(centered)} aria-label="Center lightbox" title="Center lightbox"><RotateCcw size={15} /></button>}
            <button className="scene-action" onClick={() => { setSceneOpen(true); sceneDialog.current.showModal(); }}>
              {customScene ? 'Change photo' : 'Upload your photo'} <ArrowRight size={14} />
            </button>
          </section>
          <div className="editor-tools" role="group" aria-label="Design actions">
            <button type="button" className="text-button reset" onClick={reset}><RotateCcw size={15} /> Reset design</button>
            <button type="button" className="text-button" disabled={draftBusy} onClick={saveDraft}><Save size={15} /> Save draft</button>
            {savedDraft && <button type="button" className="text-button" disabled={draftBusy} onClick={resumeDraft}>Resume draft</button>}
            <button type="button" className="text-button" disabled={invalidSize}
              onClick={() => {
                if (reference) {
                  setDesignComparisonOpen(true);
                  compareDesigns.current.showModal();
                } else {
                  rememberDesign();
                }
              }}>
              <Columns2 size={15} /> {reference ? 'Compare designs' : 'Save as Design A'}
            </button>
            <button className="mockup-launch" onClick={() => mockupDialog.current.showModal()}>
              <ArrowDownToLine size={16} /> Download mockup
            </button>
          </div>
          {editorStatus && <p className="editor-status" role="status">{editorStatus}</p>}
        </div>
        <section className="controls" aria-labelledby="panel-title">
          <div className="step-nav two" aria-label="Design steps">
            {steps.map((name, index) => <button key={name} aria-current={step === index ? 'step' : undefined} disabled={invalidSize && index !== 0} onClick={() => setStep(index)}><span>{index + 1}</span>{name}</button>)}
          </div>
          <div className="control-body">
            <h2 id="panel-title" ref={panelHeading} tabIndex={-1}>{['Build your lightbox', 'Finishing touches'][step]}</h2>
            <p className="control-description">{[design.type === 'custom' ? 'Choose a type and size, then upload your logo. We cut the lightbox to its outline.' : 'Choose a type and size, and upload your logo.',
              'Edit the lettering, image fit and back face.'][step]}</p>
            {step === 0 && <BuildControls design={design} update={update} sizeDraft={sizeDraft} setSizeDraft={setSizeDraft} invalidSize={invalidSize} trace={trace} />}
            {step === 1 && <ArtworkControls key={resetKey} design={design} update={update} />}
          </div>
          <div className="control-footer">
            <div className="price-estimate">
              <div>
                <span className="price-label">Estimated price</span>
                <small>Sample pricing in USD</small>
              </div>
              <span className="price-total" role="status">{invalidSize ? 'Size required' : price}</span>
            </div>
            <div className="control-actions">
              {step > 0 && <button className="back" aria-label="Previous step" onClick={() => goToStep(step - 1)}><ArrowLeft size={18} /></button>}
              <button className="primary" disabled={invalidSize} onClick={() => step < 1 ? goToStep(step + 1) : review.current.showModal()}>
                {step < 1 ? 'Continue to ' + steps[step + 1].toLowerCase() : 'Review design'} <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </div>
      <PricePopup price={price} invalid={invalidSize} />
      <footer className="page-footer"><span>Digital mockup · Appearance may vary in production</span></footer>
    </main>
    <DesignComparisonDialog dialog={compareDesigns} open={designComparisonOpen} onClose={() => setDesignComparisonOpen(false)} reference={reference} design={design} scene={scene} position={position}
      night={mode !== 'day'} onReplace={() => { rememberDesign(); compareDesigns.current.close(); }} />
    <MockupDialog key={mode} dialog={mockupDialog} preview={stage} design={design} mode={mode} />
    <dialog className="scene-dialog" ref={sceneDialog} aria-labelledby="scene-title"
      onClose={() => setSceneOpen(false)}
      onClick={event => { if (event.target === event.currentTarget) sceneDialog.current.close(); }}>
      {sceneOpen && <SceneDialogContent scene={scene} onImage={changeScene} onStudio={() => changeScene(null)} onClose={() => sceneDialog.current.close()} />}
    </dialog>
    <dialog className="expanded-dialog" ref={expanded} aria-label="Expanded preview" onClick={event => { if (event.target === event.currentTarget) expanded.current.close(); }}>
      <Preview {...preview} maximized onExpand={() => expanded.current.close()} />
    </dialog>
    <dialog className="review-dialog" ref={review} aria-labelledby="review-title" onClick={event => { if (event.target === event.currentTarget) review.current.close(); }}>
      <div className="review-content">
        <button className="close" aria-label="Close design summary" onClick={() => review.current.close()}><X size={20} /></button>
        <h2 id="review-title">Your lightbox</h2>
        <dl>
          <div><dt>Type</dt><dd>{typeLabel(design)}</dd></div>
          <div><dt>Size</dt><dd>{formatDesignSize(design)}</dd></div>
          <div><dt>Artwork</dt><dd>{design.artworkName || design.title || design.caption || 'Blank'}</dd></div>
          <div><dt>Estimated price</dt><dd className="review-price">{price}</dd></div>
        </dl>
        <button className="primary" onClick={() => downloadDesign(design)}>Download specifications <ArrowDownToLine size={17} /></button>
      </div>
    </dialog>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);

// When embedded in another page (the SignMakerz store), tell it how tall we are so it can size the frame without a second scrollbar.
if (window.parent !== window) {
  const reportHeight = () => window.parent.postMessage({ type: 'lightbox-customizer-height', height: document.body.offsetHeight }, '*');
  new ResizeObserver(reportHeight).observe(document.body);
  reportHeight();
}

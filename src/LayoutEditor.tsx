import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, ChevronRight, Eye, EyeOff, FileImage, FolderOpen, Layers3, Lock, LockKeyhole, Maximize2, MonitorPlay, Move, Plus, RotateCcw, Save, Search, Trash2, Type, Upload, X } from 'lucide-react';
import dishesData from './data/dishes.json';
import './editor.css';

type Dish = Record<string, any>;
type Asset = { id: string; name: string; kind: 'photo' | 'ingredient' | 'pot'; src?: string; uploaded?: boolean };
type CanvasItem = { id: string; kind: 'image' | 'ingredient' | 'pot' | 'text' | 'stamp'; assetId?: string; x: number; y: number; width: number; height: number; rotation: number; text?: string; fontSize?: number; color?: string; hidden?: boolean; locked?: boolean };
type Page = { id: string; name: string; items: CanvasItem[] };
type Project = { version: number; updatedAt: number; pages: Page[]; activePageId: string; uploads: Asset[] };
type Gesture = { id: string; mode: 'move' | 'resize' | 'rotate'; clientX: number; clientY: number; x: number; y: number; width: number; height: number; rotation: number; angle: number; centerX: number; centerY: number };

const dishes = dishesData as Dish[];
const missingPhotos = new Set(['炸紫酥肉', '正定八大碗', '重阳糕', '状元及第粥']);
const rawImage = (dish: Dish) => {
  if (dish.image?.startsWith('http')) return dish.image;
  const name = dish['图片URL'] || dish.image || '';
  return name ? `https://raw.githubusercontent.com/Molly33321/shanhai-food/redesign/public/${String(name).replace(/^\/?(?:public\/)?/, '')}` : '';
};
const foodAssets: Asset[] = dishes.filter((dish) => !missingPhotos.has(dish['菜名']) && rawImage(dish)).map((dish) => ({ id: `dish:${dish['菜名']}`, name: dish['菜名'], kind: 'photo', src: rawImage(dish) }));
const ingredientCounts = new Map<string, number>();
dishes.forEach((dish) => (dish.ingredients_list || []).forEach((name: string) => ingredientCounts.set(name, (ingredientCounts.get(name) || 0) + 1)));
const ingredientAssets: Asset[] = [...ingredientCounts].sort((a, b) => b[1] - a[1]).map(([name]) => ({ id: `ingredient:${name}`, name, kind: 'ingredient' }));
const potAsset: Asset = { id: 'decoration:pot', name: '陶罐与蒸汽', kind: 'pot' };
const builtIns = [...foodAssets, ...ingredientAssets, potAsset];
const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const item = (kind: CanvasItem['kind'], x: number, y: number, width: number, height: number, extra: Partial<CanvasItem> = {}): CanvasItem => ({ id: id(), kind, x, y, width, height, rotation: 0, ...extra });

function makeStarterProject(): Project {
  const photo = (name: string, x: number, y: number, width: number, height: number, rotation = 0) => item('image', x, y, width, height, { assetId: `dish:${name}`, rotation });
  const art = (name: string, x: number, y: number, width = 112, height = 110, rotation = 0) => item('ingredient', x, y, width, height, { assetId: `ingredient:${name}`, rotation });
  const text = (value: string, x: number, y: number, width: number, height: number, fontSize: number, color = '#1e1b17', extra: Partial<CanvasItem> = {}) => item('text', x, y, width, height, { text: value, fontSize, color, ...extra });
  const pages: Page[] = [
    { id: 'chapter-home', name: '风味序章', items: [
      text('AN EXPLORATION OF CHINESE CUISINE　 ·　 VOL. 01', 128, 116, 720, 30, 14, '#a8502f'),
      text('中国风味\n自有山海。', 118, 204, 750, 270, 94, '#1e1b17'),
      text('让食材与土地相遇，让一道菜的迁徙有迹可循。\n循着纸上的墨香，翻开中国饮食的风物志。', 132, 510, 640, 104, 25, '#746858'),
      photo('佛跳墙', 922, 132, 480, 500, -2.5), photo('麻婆豆腐', 790, 575, 250, 220, 4),
      text('风\n物\n有\n味', 1430, 188, 86, 260, 36, '#7b3343', { kind: 'stamp' }),
      text('105 道风味　 ·　 18 道迁徙　 ·　 45 个地点', 130, 730, 720, 36, 19, '#a8502f'),
    ] },
    { id: 'chapter-routes', name: '味道迁徙', items: [
      text('A MAP OF TASTE　 /　 FLAVOR JOURNEYS', 118, 108, 770, 28, 14, '#a8502f'),
      text('一味一程，\n在山海之间。', 110, 193, 820, 240, 82, '#1e1b17'),
      text('四十五条原始地点记录，按菜品归组，沿各自的时间脉络展开。', 124, 474, 760, 44, 22, '#786d5d'),
      photo('粽子', 944, 178, 440, 310, -2), photo('煲仔饭', 1090, 480, 360, 264, 2.5),
      text('江南地区　 /　 浙江嘉兴\n春秋时期　 →　 1921年', 170, 626, 620, 76, 20, '#5f6b47'),
      text('迁徙不是一道直线，而是风味在不同土地上的回响。', 168, 750, 690, 42, 19, '#786d5d'),
    ] },
    { id: 'chapter-network', name: '食材关系', items: [
      text('THE INGREDIENT COMPANIONS', 120, 104, 600, 30, 14, '#a8502f'),
      text('百味相逢，\n自成一席。', 116, 172, 630, 190, 72, '#1e1b17'),
      item('stamp', 670, 387, 390, 390, { text: '一味\n相连', color: '#a8502f', fontSize: 34 }),
      art('猪肉', 720, 405, 126, 120), art('豆腐', 1042, 405, 110, 110), art('面粉', 870, 280, 104, 100), art('鸡', 875, 590, 112, 108),
      art('葱', 591, 556, 94, 94), art('米', 1170, 550, 98, 94),
      text('关系来自真实菜谱中的食材共现，\n沿线回看共同入席的菜。', 126, 706, 580, 76, 20, '#746858'),
    ] },
    { id: 'chapter-lab', name: '搭配实验室', items: [
      text('THE FLAVOR WORKSHOP', 122, 106, 580, 30, 14, '#a8502f'),
      text('把食材交给\n这一罐山海。', 118, 177, 700, 220, 78, '#1e1b17'),
      item('pot', 650, 235, 430, 440), art('猪肉', 325, 428, 138, 130, -9), art('豆腐', 1096, 430, 130, 120, 8), art('葱', 470, 600, 100, 96, -5),
      photo('麻婆豆腐', 1202, 181, 292, 235, 3),
      text('拖入食材，听一听它们在菜谱里的旧相识。', 127, 492, 460, 70, 21, '#746858'),
    ] },
    { id: 'chapter-atlas', name: '美食图鉴', items: [
      text('THE CULINARY ATLAS　 /　 105 ENTRIES', 120, 107, 800, 30, 14, '#a8502f'),
      text('人间烟火，\n尽在一席。', 115, 174, 720, 202, 80, '#1e1b17'),
      text('以一菜一味为引，翻阅风土、人情与食材留下的故事。', 126, 413, 780, 44, 22, '#786d5d'),
      photo('东坡肉', 180, 530, 350, 286, -2), photo('佛跳墙', 595, 462, 455, 336, 1.5), photo('煲仔饭', 1114, 521, 330, 276, 2.8),
      text('风物录　·　中国传统饮食志', 125, 837, 680, 30, 18, '#a8502f'),
    ] },
  ];
  return { version: 1, updatedAt: Date.now(), pages, activePageId: pages[0].id, uploads: [] };
}

const DB_NAME = 'shanhai-layout-editor';
const DB_STORE = 'workspace';
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('shanhai-layout-editor') : null;
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(DB_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function readProject(): Promise<Project | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get('project');
    request.onsuccess = () => resolve((request.result as Project) || null);
    request.onerror = () => reject(request.error);
  });
}
async function writeProject(project: Project) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(DB_STORE, 'readwrite');
    transaction.objectStore(DB_STORE).put(project, 'project');
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => reject(transaction.error);
  });
}

function IngredientArt({ name }: { name: string }) {
  const vegetable = /菜|葱|草|叶|茶|菇|蒜|姜/.test(name), fish = /鱼|虾|蟹|鲍|参|贝|蚝/.test(name), grain = /米|面|豆|莲|薯|芋|笋/.test(name), meat = /肉|鸡|鸭|鹅|羊|牛|肘|蹄|肠|肚/.test(name);
  const fill = vegetable ? '#5f6b47' : fish ? '#75856d' : grain ? '#c8963e' : '#a8502f';
  return <svg className="editor-ingredient-art" viewBox="0 0 120 100" aria-label={name} role="img"><path d="M16 80C24 63 21 39 38 22c13-13 34-11 43 4 20-4 29 11 23 29 3 14-8 27-24 26H37c-9 0-16 0-21-1Z" fill="#fffaf0" opacity=".65"/>{fish ? <g><path d="M20 50 8 31l3 38Z" fill="#c8963e"/><path d="M19 50c17-23 50-29 78 0-28 29-61 23-78 0Z" fill={fill}/><circle cx="81" cy="47" r="4" fill="#332b20"/></g> : meat ? <path d="M26 62c-8-10-1-25 13-28 5-14 25-19 35-8 17-5 31 9 24 24 8 14-3 29-20 27-14 12-33 6-37-4-8 2-14-3-15-11Z" fill={fill}/> : <g><path d="m26 42 31-19 39 16-31 20Z" fill={fill}/><path d="m26 42 39 17v32L26 74Z" fill="#eadcbc"/><path d="m65 59 31-20v32L65 91Z" fill="#f5e8c9"/></g>}</svg>;
}
function PotIllustration() {
  return <svg viewBox="0 0 500 500" className="editor-pot-art" aria-label="中式陶罐"><g fill="none" stroke="#73513e" strokeLinecap="round" strokeLinejoin="round"><path d="M175 132c-18-14-23-37-13-58m176 58c18-14 23-37 13-58" strokeWidth="10" opacity=".44"/><path d="M195 87c-10-19-5-39 9-52m91 52c10-19 5-39-9-52" strokeWidth="9" opacity=".34"/><path d="M133 151c-22 9-32 24-32 49v44c0 92 56 159 149 159s149-67 149-159v-44c0-25-10-40-32-49-38-16-164-16-234 0Z" fill="#a8502f" strokeWidth="8"/><path d="M125 150c0-15 53-28 125-28s125 13 125 28-53 28-125 28-125-13-125-28Z" fill="#efe4cf" strokeWidth="8"/><path d="M122 222c76 26 180 26 256 0M143 309c61 17 153 17 214 0" stroke="#d89b64" strokeWidth="12"/><path d="M189 396c19 21 103 21 122 0" strokeWidth="10"/></g><path d="M160 208c54 17 126 17 180 0v36c0 17-40 31-90 31s-90-14-90-31Z" fill="#c8963e" opacity=".75"/><circle cx="250" cy="137" r="7" fill="#7b3343"/></svg>;
}

export default function LayoutEditor({ onClose }: { onClose: () => void }) {
  const [project, setProject] = useState<Project>(() => makeStarterProject());
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [category, setCategory] = useState<'all' | 'food' | 'ingredients' | 'uploads'>('all');
  const [search, setSearch] = useState('');
  const [editingPage, setEditingPage] = useState('');
  const [pageNameDraft, setPageNameDraft] = useState('');
  const [scale, setScale] = useState(1);
  const [fontSizeDraft, setFontSizeDraft] = useState(30);
  const [toast, setToast] = useState('');
  const [assetPanelOpen, setAssetPanelOpen] = useState(() => window.innerWidth > 760);
  const [layersOpen, setLayersOpen] = useState(() => window.innerWidth > 760);
  const stageShell = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const history = useRef<Project[]>([]);
  const redoHistory = useRef<Project[]>([]);
  const currentPage = project.pages.find((page) => page.id === project.activePageId) || project.pages[0];
  const currentItem = currentPage?.items.find((entry) => entry.id === selectedId) || null;
  const assets = useMemo(() => [...builtIns, ...project.uploads], [project.uploads]);
  const visibleAssets = useMemo(() => assets.filter((asset) => {
    const categoryMatch = category === 'all' || (category === 'food' && asset.kind === 'photo') || (category === 'ingredients' && asset.kind !== 'photo') || (category === 'uploads' && asset.uploaded);
    return categoryMatch && asset.name.toLowerCase().includes(search.trim().toLowerCase());
  }), [assets, category, search]);

  const showToast = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2300); }, []);
  useEffect(() => {
    let alive = true;
    readProject().then((saved) => { if (alive && saved?.pages?.length) setProject(saved); }).catch(() => showToast('本地保存不可用，请尝试导出项目')).finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [showToast]);
  useEffect(() => {
    if (!ready) return;
    setSaving(true);
    const timer = window.setTimeout(() => {
      writeProject(project).then(() => {
        setSaving(false);
        syncChannel?.postMessage({ type: 'updated', updatedAt: project.updatedAt });
      }).catch(() => { setSaving(false); showToast('保存失败，请导出项目备份'); });
    }, 420);
    return () => window.clearTimeout(timer);
  }, [project, ready, showToast]);
  useEffect(() => {
    const receive = () => { readProject().then((latest) => { if (latest && latest.updatedAt > project.updatedAt) { setProject(latest); setSelectedId(''); showToast('已同步其他窗口的最新修改'); } }); };
    if (syncChannel) syncChannel.onmessage = (event) => { if (event.data?.type === 'updated') receive(); };
    const storageSync = () => receive();
    window.addEventListener('focus', storageSync);
    return () => { window.removeEventListener('focus', storageSync); };
  }, [project.updatedAt, showToast]);
  useEffect(() => {
    const shell = stageShell.current;
    if (!shell) return;
    const observer = new ResizeObserver((entries) => { const rect = entries[0].contentRect; setScale(Math.min(rect.width / 1600, rect.height / 900)); });
    observer.observe(shell);
    return () => observer.disconnect();
  }, [preview]);
  useEffect(() => { if (currentItem?.fontSize) setFontSizeDraft(currentItem.fontSize); }, [selectedId, currentItem?.fontSize]);

  const recordHistory = () => { history.current = [...history.current.slice(-39), structuredClone(project)]; redoHistory.current = []; };
  const updateProject = (transform: (current: Project) => Project) => setProject((current) => ({ ...transform(current), updatedAt: Date.now() }));
  const updateItem = (targetId: string, transform: (entry: CanvasItem) => CanvasItem, record = false) => {
    if (record) recordHistory();
    updateProject((current) => ({ ...current, pages: current.pages.map((page) => page.id === current.activePageId ? { ...page, items: page.items.map((entry) => entry.id === targetId ? transform(entry) : entry) } : page) }));
  };
  const undo = useCallback(() => {
    const previous = history.current.pop();
    if (!previous) return;
    redoHistory.current.push(structuredClone(project));
    setProject({ ...previous, updatedAt: Date.now() });
    setSelectedId('');
  }, [project]);
  const redo = useCallback(() => {
    const next = redoHistory.current.pop();
    if (!next) return;
    history.current.push(structuredClone(project));
    setProject({ ...next, updatedAt: Date.now() });
    setSelectedId('');
  }, [project]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !typing) { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId && !typing && !preview) removeItem(selectedId);
      if (event.key === 'Escape' && preview) setPreview(false);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [selectedId, preview, undo, redo]);

  function addAsset(asset: Asset) {
    const canvasItem = asset.kind === 'photo'
      ? item('image', 580 + Math.round(Math.random() * 180), 280 + Math.round(Math.random() * 120), 360, 300, { assetId: asset.id, rotation: (Math.random() * 4 - 2) })
      : asset.kind === 'pot' ? item('pot', 630, 230, 360, 390, { assetId: asset.id }) : item('ingredient', 720, 340, 150, 150, { assetId: asset.id, rotation: (Math.random() * 10 - 5) });
    recordHistory();
    updateProject((current) => ({ ...current, pages: current.pages.map((page) => page.id === current.activePageId ? { ...page, items: [...page.items, canvasItem] } : page) }));
    setSelectedId(canvasItem.id);
  }
  function addText() {
    const entry = item('text', 590, 370, 500, 120, { text: '写下一味风物', fontSize: 48, color: '#1e1b17' });
    recordHistory();
    updateProject((current) => ({ ...current, pages: current.pages.map((page) => page.id === current.activePageId ? { ...page, items: [...page.items, entry] } : page) }));
    setSelectedId(entry.id);
  }
  function removeItem(targetId: string) { recordHistory(); updateProject((current) => ({ ...current, pages: current.pages.map((page) => page.id === current.activePageId ? { ...page, items: page.items.filter((entry) => entry.id !== targetId) } : page) })); setSelectedId(''); }
  function addPage() {
    const newPage: Page = { id: id(), name: `新页面 ${project.pages.length + 1}`, items: [] };
    recordHistory();
    updateProject((current) => ({ ...current, pages: [...current.pages, newPage], activePageId: newPage.id }));
    setSelectedId('');
    setEditingPage(newPage.id); setPageNameDraft(newPage.name);
  }
  function renamePage(targetId: string, name: string) { updateProject((current) => ({ ...current, pages: current.pages.map((page) => page.id === targetId ? { ...page, name: name.trim() || page.name } : page) })); }
  function reorderPage(targetId: string) {
    if (targetId === project.activePageId) return;
    recordHistory();
    updateProject((current) => ({ ...current, activePageId: targetId }));
    setSelectedId('');
  }
  function moveLayer(sourceId: string, destinationId: string) {
    if (sourceId === destinationId) return;
    recordHistory();
    updateProject((current) => ({ ...current, pages: current.pages.map((page) => {
      if (page.id !== current.activePageId) return page;
      const items = page.items.slice(); const from = items.findIndex((entry) => entry.id === sourceId); const to = items.findIndex((entry) => entry.id === destinationId);
      if (from < 0 || to < 0) return page;
      const [moving] = items.splice(from, 1); items.splice(to, 0, moving); return { ...page, items };
    }) }));
  }
  function moveSelected(direction: -1 | 1) {
    if (!selectedId) return;
    const index = currentPage.items.findIndex((entry) => entry.id === selectedId); const target = index + direction;
    if (target < 0 || target >= currentPage.items.length) return;
    moveLayer(selectedId, currentPage.items[target].id);
  }
  async function addUpload(file: File) {
    if (!file.type.startsWith('image/')) { showToast('请选择图片文件'); return; }
    const src = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); });
    const asset: Asset = { id: `upload:${id()}`, name: file.name.replace(/\.[^.]+$/, ''), kind: 'photo', src, uploaded: true };
    updateProject((current) => ({ ...current, uploads: [...current.uploads, asset] }));
    setCategory('uploads'); showToast('素材已加入共享素材库');
  }
  async function exportProject() {
    const payload = { ...project, exportedAt: new Date().toISOString(), projectName: '山海食集·版式项目' };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = '山海食集-版式项目.json'; link.click(); URL.revokeObjectURL(url); showToast('完整项目已导出');
  }
  async function importProject(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as Project;
      if (!Array.isArray(parsed.pages) || !parsed.pages.length || !Array.isArray(parsed.uploads)) throw new Error('invalid');
      const imported = { ...parsed, version: 1, updatedAt: Date.now(), activePageId: parsed.pages.some((page) => page.id === parsed.activePageId) ? parsed.activePageId : parsed.pages[0].id };
      recordHistory(); setProject(imported); setSelectedId(''); setPreview(false); showToast('项目与共享素材已导入');
    } catch { showToast('文件格式无法识别，请选择本工作台导出的 JSON 项目'); }
  }

  function beginGesture(event: React.PointerEvent, entry: CanvasItem, mode: Gesture['mode']) {
    if (entry.locked || preview) return;
    event.preventDefault(); event.stopPropagation();
    const stageRect = event.currentTarget.closest('.editor-stage')!.getBoundingClientRect();
    const centerX = stageRect.left + (entry.x + entry.width / 2) * scale;
    const centerY = stageRect.top + (entry.y + entry.height / 2) * scale;
    gesture.current = { id: entry.id, mode, clientX: event.clientX, clientY: event.clientY, x: entry.x, y: entry.y, width: entry.width, height: entry.height, rotation: entry.rotation, angle: Math.atan2(event.clientY - centerY, event.clientX - centerX), centerX, centerY };
    setSelectedId(entry.id); recordHistory();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }
  function updateGesture(event: React.PointerEvent) {
    const start = gesture.current;
    if (!start) return;
    const dx = (event.clientX - start.clientX) / scale, dy = (event.clientY - start.clientY) / scale;
    updateItem(start.id, (entry) => {
      if (start.mode === 'move') return { ...entry, x: Math.max(0, Math.min(1600 - entry.width, start.x + dx)), y: Math.max(0, Math.min(900 - entry.height, start.y + dy)) };
      if (start.mode === 'resize') { const factor = Math.max(.18, (start.width + dx + start.height + dy) / (start.width + start.height)); return { ...entry, width: Math.max(42, start.width * factor), height: Math.max(36, start.height * factor) }; }
      const angle = Math.atan2(event.clientY - start.centerY, event.clientX - start.centerX);
      return { ...entry, rotation: start.rotation + ((angle - start.angle) * 180) / Math.PI };
    });
  }
  function endGesture() { gesture.current = null; }

  const toggle = (targetId: string, key: 'hidden' | 'locked') => { const entry = currentPage.items.find((layer) => layer.id === targetId); if (!entry) return; updateItem(targetId, (layer) => ({ ...layer, [key]: !layer[key] }), true); };

  return <div className={`layout-editor${preview ? ' is-preview' : ''}`}>
    {!preview && <>
      <header className="editor-topbar">
        <button className="editor-back" onClick={onClose}><ArrowLeft size={17}/><span>返回山海食集</span></button>
        <div className="editor-project-title"><span className="editor-seal">山</span><div><b>山海食集 · 版式工作台</b><small>SHAN HAI FOOD ATLAS / LAYOUT STUDIO</small></div></div>
        <div className="editor-save-state"><span className={saving ? 'save-dot is-saving' : 'save-dot'}/>{saving ? '正在保存' : '已保存到项目 · 所有页面共用'}</div>
        <div className="editor-actions"><button title="撤销 Ctrl+Z" onClick={undo} disabled={!history.current.length}><RotateCcw size={16}/><span>撤销</span></button><button title="预览当前页面" onClick={() => setPreview(true)}><MonitorPlay size={16}/><span>预览</span></button><button title="导入完整项目" onClick={() => importInput.current?.click()}><FolderOpen size={16}/><span>导入</span></button><button className="editor-export" onClick={exportProject}><Save size={16}/><span>导出项目</span></button><input ref={importInput} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) importProject(file); event.currentTarget.value = ''; }}/></div>
      </header>
      <div className={`editor-workspace${assetPanelOpen ? ' assets-open' : ''}${layersOpen ? ' layers-open' : ''}`}>
        <aside className="editor-left-rail">
          <section className="page-shelf"><div className="rail-heading"><span>章节页面</span><button title="新建页面" onClick={addPage}><Plus size={17}/></button></div><div className="page-list">{project.pages.map((page, index) => <div key={page.id} className={`page-row${page.id === project.activePageId ? ' active' : ''}`}>
            <button className="page-switch" onClick={() => reorderPage(page.id)}><span className="page-number">{String(index + 1).padStart(2, '0')}</span>{editingPage === page.id ? <input autoFocus value={pageNameDraft} onChange={(event) => setPageNameDraft(event.target.value)} onBlur={() => { renamePage(page.id, pageNameDraft); setEditingPage(''); }} onKeyDown={(event) => { if (event.key === 'Enter') { renamePage(page.id, pageNameDraft); setEditingPage(''); } }} onClick={(event) => event.stopPropagation()}/> : <span className="page-title">{page.name}</span>}</button>
            <button className="page-rename" title="重命名页面" onClick={() => { setEditingPage(page.id); setPageNameDraft(page.name); }}><Type size={13}/></button>
          </div>)}</div><p className="page-hint">每页独立排版<br/>素材库由所有页面共用</p></section>
          <section className="asset-shelf"><div className="rail-heading"><span>共享美术素材</span><button title="上传透明图片" onClick={() => fileInput.current?.click()}><Upload size={16}/></button><input ref={fileInput} hidden type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) addUpload(file); event.currentTarget.value = ''; }}/></div>
            <label className="asset-search"><Search size={14}/><input aria-label="搜索素材" placeholder="找一道菜或一味食材" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
            <div className="asset-categories"><button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>全部</button><button className={category === 'food' ? 'active' : ''} onClick={() => setCategory('food')}>菜品</button><button className={category === 'ingredients' ? 'active' : ''} onClick={() => setCategory('ingredients')}>食材</button><button className={category === 'uploads' ? 'active' : ''} onClick={() => setCategory('uploads')}>我的素材</button></div>
            <button className="add-type" onClick={addText}><Type size={15}/>添加文字</button>
            <div className="asset-grid">{visibleAssets.map((asset) => <button key={asset.id} className="asset-card" title={`添加${asset.name}到画布`} onClick={() => addAsset(asset)}>
              <span className={`asset-preview ${asset.kind === 'ingredient' ? 'is-cutout' : ''}`}>{asset.kind === 'photo' ? <img src={asset.src} alt={asset.name} loading="lazy"/> : asset.kind === 'pot' ? <PotIllustration/> : <IngredientArt name={asset.name}/>}</span><span className="asset-name">{asset.name}</span><span className="asset-add-mark"><Plus size={13}/></span>
            </button>)}</div>
            <div className="asset-library-foot"><FileImage size={13}/>{foodAssets.length} 道菜品 · {ingredientAssets.length} 种食材 · 点击添加</div>
          </section>
        </aside>
        <main className="editor-center">
          <div className="canvas-toolbar"><div className="canvas-page-caption"><span>正在编排</span><b>{currentPage?.name}</b><i>1600 × 900</i></div><div className="canvas-tools"><button className="mobile-panel-toggle" onClick={() => setAssetPanelOpen((open) => !open)} title="打开共享素材库"><FileImage size={15}/></button><button className="mobile-panel-toggle" onClick={() => setLayersOpen((open) => !open)} title="打开图层"><Layers3 size={15}/></button><span className="toolbar-divider"/><button onClick={() => moveSelected(-1)} disabled={!selectedId} title="下移一层"><ArrowDown size={15}/></button><button onClick={() => moveSelected(1)} disabled={!selectedId} title="上移一层"><ArrowUp size={15}/></button><span className="toolbar-divider"/><span className="canvas-fit"><Maximize2 size={13}/>自动适配画布</span></div></div>
          <div className="editor-canvas-area"><div className="editor-stage-shell" ref={stageShell}><div className="editor-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }} onPointerDown={(event) => { if (event.target === event.currentTarget) setSelectedId(''); }}>
            <div className="stage-paper-grain"/>
            {currentPage?.items.map((entry) => {
              if (entry.hidden) return null;
              const asset = assets.find((candidate) => candidate.id === entry.assetId);
              const selected = selectedId === entry.id && !preview;
              return <div key={entry.id} className={`canvas-object object-${entry.kind}${selected ? ' is-selected' : ''}${entry.locked ? ' is-locked' : ''}`} style={{ left: entry.x, top: entry.y, width: entry.width, height: entry.height, transform: `rotate(${entry.rotation}deg)`, zIndex: currentPage.items.indexOf(entry) + 1 }} onPointerDown={(event) => { if (event.target === event.currentTarget || (event.target as HTMLElement).closest('.object-body')) beginGesture(event, entry, 'move'); }} onPointerMove={updateGesture} onPointerUp={endGesture} onPointerCancel={endGesture} onClick={() => setSelectedId(entry.id)}>
                <div className="object-body">{entry.kind === 'text' || entry.kind === 'stamp' ? <div className="canvas-text" style={{ color: entry.color, fontSize: entry.fontSize, whiteSpace: 'pre-wrap' }}>{entry.text}</div> : entry.kind === 'pot' ? <PotIllustration/> : entry.kind === 'ingredient' ? <IngredientArt name={asset?.name || ''}/> : <div className="canvas-photo-frame"><img src={asset?.src} alt={asset?.name || ''} draggable={false}/><span>{asset?.name}</span></div>}</div>
                {selected && <><span className="selection-label">{entry.kind === 'text' ? '文字排版' : asset?.name || '器物装饰'}</span><button className="object-handle rotate-handle" aria-label="旋转元素" onPointerDown={(event) => beginGesture(event, entry, 'rotate')} onPointerMove={updateGesture} onPointerUp={endGesture}><RotateCcw size={13}/></button><button className="object-handle resize-handle" aria-label="缩放元素" onPointerDown={(event) => beginGesture(event, entry, 'resize')} onPointerMove={updateGesture} onPointerUp={endGesture}/></>}
              </div>;
            })}
          </div></div><div className="canvas-area-footer"><span>拖动元素调整构图</span><span>角点缩放 · 上方手柄旋转</span></div></div>
          {!preview && <aside className="editor-inspector"><div className="inspector-heading"><Layers3 size={17}/><b>图层</b><span>{currentPage?.items.length || 0}</span></div><div className="layer-list">{[...(currentPage?.items || [])].reverse().map((entry) => {
            const asset = assets.find((candidate) => candidate.id === entry.assetId);
            const label = entry.kind === 'text' || entry.kind === 'stamp' ? entry.text?.split('\n')[0] || '文字' : asset?.name || '元素';
            return <div key={entry.id} className={`layer-row${selectedId === entry.id ? ' active' : ''}${entry.hidden ? ' hidden' : ''}`} draggable onDragStart={(event) => { event.dataTransfer.setData('text/plain', entry.id); event.dataTransfer.effectAllowed = 'move'; }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const sourceId = event.dataTransfer.getData('text/plain'); if (sourceId) moveLayer(sourceId, entry.id); }}>
              <button className="layer-select" onClick={() => setSelectedId(entry.id)}><span className="layer-kind">{entry.kind === 'text' || entry.kind === 'stamp' ? <Type size={15}/> : entry.kind === 'image' ? <FileImage size={15}/> : <span className="layer-ingredient">食</span>}</span><span className="layer-label">{label}</span><Move size={13} className="layer-grip"/></button>
              <button className="layer-action" title={entry.hidden ? '显示图层' : '隐藏图层'} onClick={() => toggle(entry.id, 'hidden')}>{entry.hidden ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button className="layer-action" title={entry.locked ? '解锁图层' : '锁定图层'} onClick={() => toggle(entry.id, 'locked')}>{entry.locked ? <LockKeyhole size={14}/> : <Lock size={14}/>}</button><button className="layer-action delete" title="删除画布元素（保留素材）" onClick={() => removeItem(entry.id)}><Trash2 size={14}/></button>
            </div>;
          })}</div>
            {currentItem && <section className="inspector-properties"><span className="properties-kicker">当前选中</span><strong>{currentItem.kind === 'text' ? '文字排版' : assets.find((asset) => asset.id === currentItem.assetId)?.name || '器物装饰'}</strong>{currentItem.kind === 'text' || currentItem.kind === 'stamp' ? <><label className="property-label">文字内容<textarea value={currentItem.text} onFocus={() => recordHistory()} onChange={(event) => updateItem(currentItem.id, (entry) => ({ ...entry, text: event.target.value }))}/></label><label className="property-label">字号 <b>{fontSizeDraft}px</b><input type="range" min="14" max="120" value={fontSizeDraft} onChange={(event) => { const size = Number(event.target.value); setFontSizeDraft(size); updateItem(currentItem.id, (entry) => ({ ...entry, fontSize: size })); }}/></label><div className="color-swatches" aria-label="文字颜色"><button title="墨褐" style={{ background: '#1e1b17' }} onClick={() => updateItem(currentItem.id, (entry) => ({ ...entry, color: '#1e1b17' }), true)}/><button title="陶土红" style={{ background: '#a8502f' }} onClick={() => updateItem(currentItem.id, (entry) => ({ ...entry, color: '#a8502f' }), true)}/><button title="苔藓绿" style={{ background: '#5f6b47' }} onClick={() => updateItem(currentItem.id, (entry) => ({ ...entry, color: '#5f6b47' }), true)}/><button title="胭脂红" style={{ background: '#7b3343' }} onClick={() => updateItem(currentItem.id, (entry) => ({ ...entry, color: '#7b3343' }), true)}/></div></> : <p>直接在画布中拖动、缩放或旋转元素。</p>}</section>}
            <div className="layer-help"><ChevronDown size={13}/>拖动图层可调整前后顺序</div>
          </aside>}
        </main>
      </div>
      <footer className="editor-footer"><span>1600 × 900　·　纸本米白 / 墨褐 / 陶土红 / 苔藓绿</span><span><i/> 所有页面共用一份美术资产库</span></footer>
      {toast && <div className="editor-toast"><Check size={15}/>{toast}</div>}
    </>}
    {preview && <div className="preview-workspace"><div className="preview-toolbar"><span><Eye size={15}/>预览 · {currentPage?.name}</span><button onClick={() => setPreview(false)}><X size={16}/>返回编辑</button></div><div className="preview-canvas-shell"><div className="editor-stage preview-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}><div className="stage-paper-grain"/>{currentPage?.items.filter((entry) => !entry.hidden).map((entry, index) => { const asset = assets.find((candidate) => candidate.id === entry.assetId); return <div key={entry.id} className={`canvas-object object-${entry.kind}`} style={{ left: entry.x, top: entry.y, width: entry.width, height: entry.height, transform: `rotate(${entry.rotation}deg)`, zIndex: index + 1 }}><div className="object-body">{entry.kind === 'text' || entry.kind === 'stamp' ? <div className="canvas-text" style={{ color: entry.color, fontSize: entry.fontSize, whiteSpace: 'pre-wrap' }}>{entry.text}</div> : entry.kind === 'pot' ? <PotIllustration/> : entry.kind === 'ingredient' ? <IngredientArt name={asset?.name || ''}/> : <div className="canvas-photo-frame"><img src={asset?.src} alt={asset?.name || ''}/><span>{asset?.name}</span></div>}</div></div>; })}</div></div></div>}
  </div>;
}


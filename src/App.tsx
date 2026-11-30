import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, BookOpen, Compass, Flame, MapPin, Network, PanelsTopLeft, Search, SlidersHorizontal, Sparkles, Utensils, X } from 'lucide-react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import dishesData from './data/dishes.json';
import routesData from './data/routes.json';
import LayoutEditor from './LayoutEditor';

type Dish = Record<string, any>;
type Route = Record<string, any>;
const dishes = dishesData as Dish[];
const routes = routesData as Route[];
const nav = [
  ['home', '风味序章'],
  ['routes', '味道迁徙'],
  ['network', '食材关系'],
  ['lab', '搭配实验室'],
  ['atlas', '美食图鉴'],
];
const colors = ['#a8502f', '#5f6b47', '#c8963e', '#7b3343'];

const locations: Record<string, [number, number]> = {
  成都: [30.5728, 104.0668], 香港: [22.3193, 114.1694], 台湾: [23.7, 121], 美国: [39.8, -98.6],
  北京: [39.9042, 116.4074], 济宁: [35.4146, 116.5871], 滕州: [35.077, 117.15], 吐鲁番: [42.95, 89.18],
  长崎: [32.7503, 129.8777], 杭州: [30.2741, 120.1551], 苏州: [31.2989, 120.5853], 南京: [32.0603, 118.7969],
  广州: [23.1291, 113.2644], 福州: [26.0745, 119.2965], 长沙: [28.2282, 112.9388], 武汉: [30.5928, 114.3055], 黄冈: [30.4537, 114.8724],
  西安: [34.3416, 108.9398], 重庆: [29.563, 106.5516], 上海: [31.2304, 121.4737], 天津: [39.0842, 117.201],
  扬州: [32.3942, 119.4129], 泉州: [24.8741, 118.6757], 沈阳: [41.8057, 123.4315], 哈尔滨: [45.8038, 126.535],
  澳门: [22.1987, 113.5439], 厦门: [24.4798, 118.0894], 台南: [22.9999, 120.2269], 台州: [28.6564, 121.4208],
  嘉兴: [30.7461, 120.7555], 太原: [37.8706, 112.5489], 宿州: [33.6464, 116.9639], 常熟: [31.6539, 120.7522],
  广水: [31.6199, 113.826], 开封: [34.7972, 114.3076], 徐州: [34.2044, 117.2858], 德州: [37.4355, 116.3593],
  禹城: [36.93, 116.64], 昆明: [24.8801, 102.8329], 正定: [38.1462, 114.5703], 永州: [26.4203, 111.6134],
  洛阳: [34.6197, 112.454], 济南: [36.6512, 117.1201], 湘潭: [27.8297, 112.944], 绍兴: [30.0303, 120.5802],
  肇庆: [23.0469, 112.4653], 蒙自: [23.3962, 103.3649], 达州: [31.2096, 107.468], 钟祥: [31.1678, 112.587],
  镇江: [32.1878, 119.425], 长春: [43.8171, 125.3235], 顺德: [22.805, 113.293], 黄山: [29.7147, 118.3376],
  绩溪: [30.07, 118.58], 丰都: [29.863, 107.731], 新加坡: [1.3521, 103.8198], 澳大利亚: [-25.3, 133.8], 法国: [46.2, 2.2],
};
const regions: Record<string, [number, number]> = {
  中原: [34.2, 112], 江南: [31.1, 120.2], 湖南: [27.6, 111.7], 广东: [23.4, 113.2],
  吉林: [43.9, 126.5], 新疆: [41.7, 86.5], 安徽: [31.8, 117.2], 山东: [36.3, 118.0],
  福建: [26.1, 118.0], 四川: [30.6, 102.8], 东北: [43.2, 126.0], 日本: [36.2, 138.2],
  澳大利亚: [-25.3, 133.8], 法国: [46.2, 2.2], 美国: [39.8, -98.6], 台湾: [23.7, 121],
};
const cityKeys = Object.keys(locations).sort((a, b) => b.length - a.length);
const regionKeys = Object.keys(regions).sort((a, b) => b.length - a.length);
function coordinateFor(place: string) {
  const normalized = (place || '').replace(/自治区|特别行政区|省|市|地区|自治州/g, '');
  if (normalized.startsWith('湖南') && normalized.includes('洛阳')) return { center: regions['湖南'], region: true };
  const city = cityKeys.find((key) => normalized.includes(key));
  if (city) return { center: locations[city], region: false };
  const region = regionKeys.find((key) => normalized.includes(key));
  return region ? { center: regions[region], region: true } : null;
}
function MapFocus({ routes, all }: { routes: Route[]; all: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (all) {
      map.setView([32, 106], 3, { animate: true });
      return;
    }
    const points = routes.map((route) => coordinateFor(route['地点'])?.center).filter(Boolean) as [number, number][];
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 5, { animate: true });
    else map.fitBounds(L.latLngBounds(points).pad(.35), { maxZoom: 5, animate: true });
  }, [map, routes, all]);
  return null;
}
function periodOrder(value: string) {
  const match = value.match(/\d{3,4}/);
  if (match) return Number(match[0]);
  const order: Record<string, number> = {
    夏: -2000, 商: -1600, 周: -1046, 春秋: -770, 战国: -475, 秦: -221, 汉: -206, 三国: 220,
    晋: 265, 南北朝: 420, 隋: 581, 唐: 618, 五代: 907, 北宋: 960, 南宋: 1127, 宋: 960,
    元: 1271, 明: 1368, 清: 1644, 民国: 1912, 江户: 1603, 上世纪: 1900, '20世纪': 1900,
  };
  const key = Object.keys(order).find((period) => value.includes(period));
  if (!key) return Number.MAX_SAFE_INTEGER;
  if (value.includes('中期')) return order[key] + 50;
  if (value.includes('后期')) return order[key] + 80;
  if (value.includes('年间')) return order[key] + 20;
  return order[key];
}
function imagePath(dish?: Dish) {
  const source = dish?.image || dish?.['图片URL']?.replace(/^/, '/');
  return source?.startsWith('/images/') ? 'https://raw.githubusercontent.com/Molly33321/shanhai-food/redesign/public' + source : source;
}
function graphPosition(index: number, count: number) {
  const angle = (-90 + (360 * index) / Math.max(1, count)) * Math.PI / 180;
  return { x: 50 + Math.cos(angle) * 34, y: 50 + Math.sin(angle) * 34 };
}
function safeName(value: string) {
  return String(value).replace(/[<>&"]/g, '');
}
function makeMapIcon(route: Route, offsetX: number, offsetY: number, color: string) {
  const dish = dishes.find((item) => item['菜名'] === route['菜名']);
  const name = safeName(route['菜名']);
  const source = encodeURI(imagePath(dish) || '');
  const html = '<div class="route-pin" style="--pin-color:' + color + ';--pin-x:' + offsetX + 'px;--pin-y:' + offsetY + 'px"><img src="' + source + '" alt="" aria-hidden="true" onerror="this.hidden=true"/><span>' + name + '</span></div>';
  return L.divIcon({ className: 'route-pin-wrap', html, iconSize: [48, 48], iconAnchor: [24, 24], popupAnchor: [0, -24] });
}

function MapCollisionLayer({ routes, dishNames }: { routes: Route[]; dishNames: string[] }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useEffect(() => {
    const refresh = () => setZoom(map.getZoom());
    map.on('zoomend moveend', refresh);
    return () => { map.off('zoomend moveend', refresh); };
  }, [map]);

  const entries = routes.flatMap((route) => {
    const found = coordinateFor(route['地点']);
    return found ? [{ route, found, point: map.project(found.center, zoom) }] : [];
  });
  const groups: Array<{ items: typeof entries; points: L.Point[] }> = [];
  entries.forEach((entry) => {
    // Cluster by screen distance so nearby photos stay legible at every zoom.
    // Co-located records remain a single selectable stack instead of hiding one another.
    const group = groups.find((candidate) =>
      candidate.points.every((point) => point.distanceTo(entry.point) < 58)
    );
    if (group) { group.items.push(entry); group.points.push(entry.point); }
    else groups.push({ items: [entry], points: [entry.point] });
  });

  return <>
    {entries.filter(({ found, route }) => found.region || route['节点类型'] === 'region').map(({ route, found }, index) =>
      <Circle key={'area-' + index} center={found.center}
        radius={route['地点'].includes('美国') ? 1400000 : route['地点'].includes('澳大利亚') ? 1300000 : 190000}
        pathOptions={{ color: colors[dishNames.indexOf(route['菜名']) % colors.length], weight: 1.4, opacity: .68, fillColor: colors[dishNames.indexOf(route['菜名']) % colors.length], fillOpacity: .12, dashArray: '4 7' }}/>
    )}
    {groups.map((group, groupIndex) => {
      const x = group.points.reduce((sum, point) => sum + point.x, 0) / group.points.length;
      const y = group.points.reduce((sum, point) => sum + point.y, 0) / group.points.length;
      const centerPoint = new L.Point(x, y);
      const center = map.unproject(centerPoint, zoom);
      if (group.items.length > 1) {
        const bounds = L.latLngBounds(group.items.map(({ found }) => found.center));
        return <Marker key={'cluster-' + groupIndex} position={center} icon={makeClusterIcon(group.items.map(({ route }) => route))}
          eventHandlers={{ click: () => {
            const samePlace = bounds.getNorthEast().equals(bounds.getSouthWest());
            if (samePlace) map.setView(center, Math.min(11, map.getZoom() + 2), { animate: true });
            else map.fitBounds(bounds.pad(.55), { maxZoom: 11, animate: true });
          }}}>
          <Popup>
            <b>{group.items.length} 条地点记录</b>
            <ol className="cluster-records">{group.items.map(({ route }, index) =>
              <li key={index}><strong>{route['菜名']}</strong><span>{route['时间']} · {route['地点']}</span></li>
            )}</ol>
            <small>点击照片簇放大地图；同地点记录可在此逐条查看。</small>
          </Popup>
        </Marker>;
      }
      return group.items.map(({ route, found, point }, itemIndex) => {
        const dish = dishes.find((item) => item['菜名'] === route['菜名']);
        const color = colors[dishNames.indexOf(route['菜名']) % colors.length];
        let offsetX = 0, offsetY = 0;
        if (group.items.length > 1) {
          const dx = point.x - centerPoint.x, dy = point.y - centerPoint.y;
          const distance = Math.hypot(dx, dy);
          const angle = distance > .1 ? Math.atan2(dy, dx) : (itemIndex / group.items.length) * Math.PI * 2 - Math.PI / 2;
          const spread = distance > .1 ? 32 : 42;
          offsetX = Math.cos(angle) * spread;
          offsetY = Math.sin(angle) * spread;
        }
        return <Marker key={'route-' + groupIndex + '-' + itemIndex} position={found.center}
          icon={makeMapIcon(route, offsetX, offsetY, color)}>
          <Popup><b>{route['菜名']}</b><br/>{route['时间']} · {route['地点']}<br/>{found.region || route['节点类型'] === 'region' ? '原始记录：区域范围' : '原始地点记录 · 城市定位'}</Popup>
        </Marker>;
      });
    })}
  </>;
}

function makeClusterIcon(routes: Route[]) {
  const photos = routes.slice(0, 3).map((route) => {
    const dish = dishes.find((item) => item['菜名'] === route['菜名']);
    return encodeURI(imagePath(dish) || '');
  });
  const imageStack = photos.map((src, index) => '<img style="--stack-index:' + index + '" src="' + src + '" alt="" onerror="this.hidden=true"/>').join('');
  const html = '<div class="route-cluster" aria-label="' + routes.length + ' 条地点记录"><div class="route-cluster-photos">' + imageStack + '</div><b>' + routes.length + '</b></div>';
  return L.divIcon({ className: 'route-cluster-wrap', html, iconSize: [62, 56], iconAnchor: [31, 28], popupAnchor: [0, -25] });
}

function IngredientArt({ name, variant = 0 }: { name: string; variant?: number }) {
  const green = ['#5f6b47', '#879264', '#b8c394'][variant % 3];
  const red = ['#a8502f', '#c7794e', '#e0a26d'][variant % 3];
  const gold = ['#c8963e', '#e2bd68', '#ad772a'][variant % 3];
  const isMushroom = /菇|菌|蘑|木耳/.test(name);
  const isFish = /鱼|虾|蟹|鲍|海参|鱼翅|贝|蚝/.test(name);
  const isMeat = /肉|鸡|鸭|鹅|羊|牛|肘|蹄|肝|肠|肚|腰|火腿|猪油|牛油/.test(name);
  const isEgg = /蛋|卵/.test(name);
  const isTofu = /豆腐|豆干/.test(name);
  const isSauce = /酱|油|酒|醋|蜜|奶|汤/.test(name);
  const isLeaf = /菜|葱|草|叶|茶|菇|香菇|芹|蒜/.test(name);
  const isFruit = /椒|柿|枣|梅|山楂|柑|橘|瓜|桃/.test(name);
  const isGrain = /米|面|豆|莲|薯|芋|笋/.test(name);
  const fill = isLeaf ? green : isFruit ? red : isGrain ? gold : '#b86d55';
  return <svg className="ingredient-art" viewBox="0 0 120 100" role="img" aria-label={name}>
    <path d="M16 80C24 63 21 39 38 22c13-13 34-11 43 4 20-4 29 11 23 29 3 14-8 27-24 26H37c-9 0-16 0-21-1Z" fill="#fffaf0" opacity=".62"/>
    {isMushroom ? <g><path d="M19 57c3-21 20-36 42-36s39 15 42 36c-20 11-64 11-84 0Z" fill={red}/><path d="M50 56h22l8 30H42Z" fill="#efe0bd"/><path d="M23 57c18 7 56 7 76 0M38 42c8-5 22-8 31-5" fill="none" stroke="#fff1d8" strokeWidth="3"/><circle cx="42" cy="48" r="3" fill="#f8e3b8"/><circle cx="72" cy="45" r="3" fill="#f8e3b8"/></g>
    : isFish ? <g><path d="M20 50 8 31l3 38Z" fill={gold}/><path d="M19 50c17-23 50-29 78 0-28 29-61 23-78 0Z" fill={green}/><path d="M49 34 61 21l8 16M48 66l15 13 9-17" fill={red}/><circle cx="81" cy="47" r="4" fill="#332b20"/><path d="M30 50c14-9 30-12 43-9" fill="none" stroke="#e8d4ac" strokeWidth="3"/></g>
    : isMeat ? <g><path d="M26 62c-8-10-1-25 13-28 5-14 25-19 35-8 17-5 31 9 24 24 8 14-3 29-20 27-14 12-33 6-37-4-8 2-14-3-15-11Z" fill={red}/><path d="M35 56c8-9 16-10 25-3s16 5 24-4" fill="none" stroke="#f5d7bd" strokeWidth="6" strokeLinecap="round"/><path d="M45 39c7-4 12-3 16 1M69 65c5 2 9 1 13-2" fill="none" stroke="#f6dfbd" strokeWidth="3" strokeLinecap="round"/><circle cx="39" cy="66" r="4" fill="#f5e8cf"/></g>
    : isEgg ? <g><path d="M60 19c-17 0-32 24-32 43s14 27 32 27 32-8 32-27S77 19 60 19Z" fill="#fff8e9" stroke="#cfc1a9" strokeWidth="2"/><path d="M60 43c-10 0-18 7-18 17s8 16 18 16 18-6 18-16-8-17-18-17Z" fill={gold}/><circle cx="56" cy="55" r="4" fill="#f4d27f"/></g>
    : isTofu ? <g><path d="m26 42 31-19 39 16-31 20Z" fill="#fff5dc"/><path d="m26 42 39 17v32L26 74Z" fill="#eadcbc"/><path d="m65 59 31-20v32L65 91Z" fill="#f5e8c9"/><path d="m35 46 28 12M72 58l17-11" stroke="#d3c3a2" strokeWidth="2"/></g>
    : isSauce ? <g><path d="M44 27h31l-3 12 8 8v35c0 8-8 13-21 13s-21-5-21-13V47l8-8Z" fill={gold}/><path d="M44 28h31v9H44Z" fill={red}/><path d="M42 54c10 5 25 5 38 0M45 68c8 4 21 5 32 1" fill="none" stroke="#f7e7bf" strokeWidth="3"/><path d="M53 22h13v5H53Z" fill="#745039"/></g>
    : isLeaf ? <g><path d="M20 69C34 48 54 31 95 22 88 53 62 78 26 78Z" fill={fill}/><path d="M28 72C48 56 65 43 89 28" fill="none" stroke="#f5ebd5" strokeWidth="3"/><path d="M47 58 43 42M64 47l1-17M58 51l18 2" stroke="#f5ebd5" strokeWidth="2"/></g>
    : isFruit ? <g><path d="M38 35c2-11 15-17 23-8 8-9 23-4 23 9 11 3 16 15 10 26-8 15-25 24-35 24S31 69 28 57c-3-10 1-19 10-22Z" fill={fill}/><path d="M58 29c5-12 13-14 22-13-4 8-11 12-22 13Z" fill={green}/><path d="M50 43c6 5 8 14 4 22" stroke="#f5d39b" strokeWidth="3" opacity=".7"/></g>
    : isGrain ? <g><path d="M27 65c15-27 42-40 72-37-4 29-31 51-67 51Z" fill={fill}/><path d="M38 70c18-14 33-24 55-34" stroke="#fff0c9" strokeWidth="3"/><circle cx="47" cy="59" r="4" fill="#fff0c9"/><circle cx="60" cy="51" r="4" fill="#fff0c9"/><circle cx="74" cy="44" r="4" fill="#fff0c9"/></g>
    : <g><path d="M24 42c0-15 15-22 36-22s36 7 36 22v24c0 17-16 24-36 24S24 83 24 66Z" fill={fill}/><path d="M26 43c0-9 16-15 34-15s34 6 34 15-16 14-34 14-34-5-34-14Z" fill="#e6a17d"/><path d="M39 44c9-5 21-7 39-3" stroke="#f8d9bc" strokeWidth="4" opacity=".8"/></g>}
    <path d="M20 82h82" stroke="#8b7056" strokeWidth="2" strokeLinecap="round" opacity=".4"/>
  </svg>;
}
function IngredientTile({ name, count, selected, disabled, variant, onClick, onDragStart, onPointerDown, onPointerUp }: { key?: React.Key; name: string; count: number; selected: boolean; disabled?: boolean; variant: number; onClick: () => void; onDragStart: (event: React.DragEvent) => void; onPointerDown: () => void; onPointerUp: () => void }) {
  return <button type="button" draggable={!disabled} onDragStart={onDragStart} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onClick={onClick} aria-pressed={selected} disabled={disabled} className={'ingredient-tile' + (selected ? ' is-selected' : '') + (disabled ? ' is-disabled' : '')}>
    <span className="ingredient-cutout"><IngredientArt name={name} variant={variant}/><i className="paper-shadow"/></span>
    <b>{name}</b><small>{count} 道菜</small>
    {selected && <span className="selected-seal">已入罐</span>}
  </button>;
}

function App() {
  const [page, setPage] = useState('home');
  const previousPage = useRef('home');
  const [chapterCurtain, setChapterCurtain] = useState<{ target: string; phase: 'cover' | 'reveal' } | null>(null);
  const navigateTo = (target: string) => {
    if (target === page || chapterCurtain) return;
    setChapterCurtain({ target, phase: 'cover' });
  };
  const curtainTitle = nav.find(([id]) => id === chapterCurtain?.target)?.[1] || '';
  const [query, setQuery] = useState('');
  const [province, setProvince] = useState('全部');
  const [flavor, setFlavor] = useState('全部');
  const [picked, setPicked] = useState<string[]>([]);
  const [active, setActive] = useState<Dish | null>(null);
  const [routeDish, setRouteDish] = useState('全部');
  const [focusIngredient, setFocusIngredient] = useState('');
  const [cooking, setCooking] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [atlasIndex, setAtlasIndex] = useState(0);
  const draggedIngredient = useRef('');
  const pointerDropHandled = useRef(false);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [page]);

  const provinces = useMemo(() => ['全部', ...Array.from(new Set(dishes.map((dish) => dish['省份'])))], []);
  const flavors = useMemo(() => ['全部', ...Array.from(new Set(dishes.map((dish) => dish['味型'])))], []);
  const ingredients = useMemo(() => {
    const counts = new Map<string, number>();
    dishes.forEach((dish) => (dish.ingredients_list || []).forEach((name: string) => counts.set(name, (counts.get(name) || 0) + 1)));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, []);
  const ingredientCount = (name: string) => ingredients.find(([item]) => item === name)?.[1] || 1;
  const matchingDishes = picked.length ? dishes.filter((dish) => picked.every((item) => (dish.ingredients_list || []).includes(item))) : [];
  const candidates = useMemo(() => {
    const subset = picked.length ? dishes.filter((dish) => picked.every((item) => (dish.ingredients_list || []).includes(item))) : dishes;
    const allowed = new Set<string>();
    subset.forEach((dish) => (dish.ingredients_list || []).forEach((name: string) => { if (!picked.includes(name)) allowed.add(name); }));
    return ingredients.filter(([name]) => allowed.has(name));
  }, [picked, ingredients]);
  const ingredientNodes = useMemo(() => ingredients.map(([name, count]) => ({ name, count })), [ingredients]);
  const networkMain = focusIngredient || ingredientNodes[0]?.name || '';
  const related = useMemo(() => {
    if (!networkMain) return [];
    return ingredientNodes.map((node) => {
      const shared = dishes.filter((dish) => (dish.ingredients_list || []).includes(networkMain) && (dish.ingredients_list || []).includes(node.name));
      return { ...node, shared: shared.length, dishes: shared };
    }).filter((node) => node.name !== networkMain && node.shared > 0).sort((a, b) => b.shared - a.shared || b.count - a.count).slice(0, 8);
  }, [networkMain, ingredientNodes]);
  const routeNames = useMemo(() => Array.from(new Set(routes.map((route) => route['菜名'] as string))), []);
  const visibleRoutes = useMemo(() => routes.filter((route) => routeDish === '全部' || route['菜名'] === routeDish), [routeDish]);
  const routeGroups = useMemo(() => routeNames.map((name) => ({
    name,
    dish: dishes.find((dish) => dish['菜名'] === name),
    items: routes.filter((route) => route['菜名'] === name).slice().sort((a, b) => periodOrder(a['时间']) - periodOrder(b['时间'])),
  })), [routeNames]);
  const filteredDishes = dishes.filter((dish) =>
    (province === '全部' || dish['省份'] === province) &&
    (flavor === '全部' || dish['味型'] === flavor) &&
    (String([dish['菜名'], dish['省份'], dish['城市'], dish['食材'], dish['标签']].join(' ')).toLowerCase().includes(query.toLowerCase()))
  );
  const atlasDish = filteredDishes[Math.min(atlasIndex, Math.max(0, filteredDishes.length - 1))];

  const openLayoutEditor = () => { previousPage.current = page; setPage('editor'); };

  const toggleIngredient = (name: string) => {
    setRevealed(false);
    setPicked((current) => current.includes(name) ? current.filter((item) => item !== name) : current.concat(name));
  };
  const dropIngredient = (event: React.DragEvent) => {
    event.preventDefault();
    if (pointerDropHandled.current) { pointerDropHandled.current = false; return; }
    const name = event.dataTransfer.getData('text/plain') || draggedIngredient.current;
    if (name && !picked.includes(name) && candidates.some(([item]) => item === name)) toggleIngredient(name);
    draggedIngredient.current = '';
  };
  const cook = () => {
    if (picked.length < 2 || !matchingDishes.length || cooking) return;
    setRevealed(false);
    setCooking(true);
    window.setTimeout(() => { setCooking(false); setRevealed(true); }, 2300);
  };
  const resetLab = () => { setPicked([]); setCooking(false); setRevealed(false); };

  if (page === 'editor') return <LayoutEditor onClose={() => setPage(previousPage.current)}/>;

  return <div className="app">
    <header className="topbar">
      <button className="brand" onClick={() => navigateTo('home')} aria-label="返回风味序章"><span className="brand-mark">山</span><span>山海食集<small>SHAN HAI · FOOD ATLAS</small></span></button>
      <nav aria-label="主要章节">{nav.map(([id, label], index) => <button key={id} className={page === id ? 'active' : ''} onClick={() => navigateTo(id)}><i>0{index + 1}</i>{label}</button>)}</nav>
      <div className="top-right"><span>一席风味，万里山河</span><button className="editor-entry" onClick={openLayoutEditor}><PanelsTopLeft size={15}/>版式工作台</button><button className="round" onClick={() => navigateTo('atlas')} aria-label="打开美食图鉴"><BookOpen size={17}/></button></div>
    </header>

    <AnimatePresence>
      {chapterCurtain && <motion.div
        className="chapter-curtain"
        style={{ '--chapter-accent': colors[Math.max(0, nav.findIndex(([id]) => id === chapterCurtain.target)) % colors.length] } as React.CSSProperties}
        initial={{ clipPath: 'inset(100% 0 0 0)' }}
        animate={{ clipPath: chapterCurtain.phase === 'cover' ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)' }}
        transition={{ duration: .48, ease: [.76, 0, .24, 1] }}
        onAnimationComplete={() => {
          if (!chapterCurtain) return;
          if (chapterCurtain.phase === 'cover') {
            setPage(chapterCurtain.target);
            setChapterCurtain({ ...chapterCurtain, phase: 'reveal' });
          } else setChapterCurtain(null);
        }}
        aria-hidden="true"
      >
        <span className="curtain-kicker">山海食集　·　章节翻阅</span>
        <strong>{curtainTitle}</strong>
        <i className="curtain-seal">食</i>
        <span className="curtain-index">A FIELD GUIDE TO CHINESE CUISINE</span>
      </motion.div>}
    </AnimatePresence>
    <main><AnimatePresence mode="wait">
      <motion.div key={page} className="chapter" initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0)' }} exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }} transition={{ duration: .62, ease: [.22, 1, .36, 1] }}>
        {page === 'home' && <section className="hero">
          <div className="hero-grain"/><div className="hero-meta"><span>AN EXPLORATION OF CHINESE CUISINE</span><span>VOL. 01 — 山海食集</span></div>
          <div className="hero-copy"><div className="eyebrow"><span/> 从一味出发，循山海而行</div><h1>中国风味<br/><em>自有山海。</em></h1>
            <p>让食材与土地相遇，让一道菜的迁徙有迹可循。<br/>循着纸上的墨香，翻开中国饮食的风物志。</p>
            <button className="cta" onClick={() => navigateTo('routes')}>循味而行 <ArrowUpRight size={17}/></button>
            <div className="hero-numbers"><span><b>105</b> 道风味</span><i/><span><b>18</b> 道迁徙</span><i/><span><b>45</b> 个地点</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-disc"/>
            <svg className="hero-terrain" viewBox="0 0 620 500" aria-hidden="true">
              <defs><filter id="terrain-soft"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></defs>
              <path d="M92 136 131 103 176 111 202 79 248 91 278 72 322 98 363 83 397 109 438 96 464 122 507 131 492 163 519 191 494 216 462 210 444 242 410 237 392 273 363 264 346 300 314 295 294 330 269 314 245 345 212 333 192 307 160 303 156 275 131 264 127 236 104 225 113 198 92 180Z" fill="#d1b891" opacity=".46" filter="url(#terrain-soft)"/>
              <path d="M145 150 205 139 232 115 270 127 290 159 332 153 361 171 350 204 315 215 298 247 257 236 228 257 201 233 166 235 148 205Z" fill="#b85c3b" opacity=".25"/>
              <path d="M286 119 326 103 364 118 382 146 421 140 451 162 432 191 396 188 373 214 341 207 322 231 296 210 307 179Z" fill="#74805b" opacity=".3"/>
              <path d="M114 220c57 23 100-13 150 2 53 16 66 57 120 49 53-8 79-48 142-27" fill="none" stroke="#a8502f" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round"/>
              <circle cx="180" cy="214" r="6" fill="#a8502f"/><circle cx="350" cy="262" r="6" fill="#a8502f"/><circle cx="457" cy="235" r="6" fill="#a8502f"/>
              <text x="133" y="181">川蜀</text><text x="287" y="154">江淮</text><text x="421" y="197">山海</text>
            </svg>
            <div className="paper-frame frame-back"><span>风物 / 01</span></div>
            <figure className="hero-photo hero-photo-main"><img src={imagePath(dishes.find((dish) => dish['菜名'] === '佛跳墙'))} alt="佛跳墙" fetchPriority="high"/><figcaption>福州 · 山海珍味 <b>图一</b></figcaption></figure>
            <figure className="hero-photo hero-photo-small"><img src={imagePath(dishes.find((dish) => dish['菜名'] === '麻婆豆腐'))} alt="麻婆豆腐"/><figcaption>川味 · 麻辣鲜香</figcaption></figure>
            <span className="hero-stamp">食<br/>之<br/>有<br/>味</span><span className="hero-caption">以食为引<br/>循味而行</span>
          </div>
          <div className="hero-bottom"><span>SCROLL TO DISCOVER <ArrowDown size={13}/></span><span>纸上饮食志　·　中国传统风味</span></div>
          <div className="hero-index">01 <b>/</b> 05</div>
        </section>}

        {page === 'routes' && <section className="page-section route-page">
          <div className="section-head"><div><div className="eyebrow"><span/> A MAP OF TASTE</div><h2>一味一程<span>，在山海之间。</span></h2><p>四十五条原始地点记录，按菜品归组，沿各自的时间脉络展开。</p></div><div className="stat-block"><strong>45</strong><small>条地点记录 · {routeNames.length} 道菜</small></div></div>
          <div className="map-toolbar"><label htmlFor="route-dish">选一道菜，循它的路</label><select id="route-dish" value={routeDish} onChange={(event) => setRouteDish(event.target.value)}><option>全部</option>{routeNames.map((name) => <option key={name}>{name}</option>)}</select><span>{visibleRoutes.length} / 45 条地点记录</span><div className="map-legend"><i/>城市节点　<i className="region-dot"/>区域范围</div></div>
          <div className="map-layout">
            <div className="route-ledger">
              <div className="ledger-top"><span>迁徙笺 / {routeDish === '全部' ? '十八味' : routeDish}</span><small>按记录时间排序</small></div>
              {routeGroups.filter((group) => routeDish === '全部' || group.name === routeDish).map((group, groupIndex) => <article className="route-group" key={group.name} style={{ '--route-color': colors[groupIndex % colors.length] } as React.CSSProperties}>
                <button className="route-group-title" onClick={() => setRouteDish(routeDish === group.name ? '全部' : group.name)}><span className="route-count">{String(group.items.length).padStart(2, '0')}</span><b>{group.name}</b><small>{group.dish?.['省份']} · {group.dish?.['城市']}</small></button>
                <ol>{group.items.map((route, index) => <li key={group.name + route['时间'] + route['地点']}><i className={route['节点类型'] === 'region' ? 'region-node' : ''}/><span>{route['时间']}</span><b>{route['地点']}</b>{index < group.items.length - 1 && <em/>}</li>)}</ol>
              </article>)}
            </div>
            <div className="map-shell"><MapContainer center={[32, 106]} zoom={3} minZoom={2} maxZoom={8} scrollWheelZoom className="map">
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
              <MapFocus routes={visibleRoutes} all={routeDish === '全部'}/>
              <MapCollisionLayer routes={visibleRoutes} dishNames={routeNames}/>

            </MapContainer><div className="map-note"><span>FIELD NOTES / 01</span><b>地点依记录而落</b><p>照片标记锚定原始城市坐标；区域记录以范围圆呈现。地图只绘制数据中已有的45条记录。</p><small>总览会合并密集地点簇；点击照片簇放大，展开后可查看菜名、时间与地点。</small></div></div>
          </div>
        </section>}

        {page === 'network' && <section className="page-section network-page">
          <div className="section-head"><div><div className="eyebrow"><span/> INGREDIENT COMPANIONS</div><h2>食材相逢<span>，成就一席。</span></h2><p>选一味食材，沿着真实菜品里的共现关系，读懂它常与谁同席。</p></div><div className="stat-block"><strong>{ingredients.length}</strong><small>种食材 · 共现自105道菜</small></div></div>
          <div className="network-controls"><label htmlFor="focus-ingredient">从一味食材开始</label><select id="focus-ingredient" value={networkMain} onChange={(event) => setFocusIngredient(event.target.value)}>{ingredients.map(([name]) => <option key={name}>{name}</option>)}</select><button className="text-link" onClick={() => { setPicked([networkMain]); navigateTo('lab'); }}>带入搭配实验室 <ArrowUpRight size={15}/></button></div>
          <div className="companions-layout">
            <div className="companion-map">
              <div className="map-paper-label">共味图谱 <span>按共现菜品数排序</span></div>
              <div className="companion-graph" role="group" aria-label={`${networkMain} 的食材共现图谱`}>
                <svg className="graph-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {related.map((node, index) => { const point = graphPosition(index, related.length); return <line key={node.name} x1="50" y1="50" x2={point.x} y2={point.y} strokeWidth={Math.min(1.8, .55 + node.shared * .18)} className="graph-thread"/>; })}
                </svg>
                <div className="graph-center"><IngredientArt name={networkMain}/><b>{networkMain}</b><small>所选食材</small></div>
                {related.map((node, index) => { const point = graphPosition(index, related.length); return <button className="graph-node" key={node.name} style={{ left: `${point.x}%`, top: `${point.y}%` }} onClick={() => setFocusIngredient(node.name)} aria-label={`${node.name}，与${networkMain}共同出现在${node.shared}道菜中`}>
                  <span className="graph-node-art"><IngredientArt name={node.name} variant={index + 1}/></span><b>{node.name}</b><small>{node.shared} 道同席</small>
                </button>; })}
              </div>
              <div className="graph-legend"><span><i/>共现菜越多，连线越浓</span><span>点选食材，查看它的搭配</span></div>
              <div className="method-note">关系依据：两种食材同时出现在同一道菜的原始 ingredients_list 中。只显示真实共现，不补充推测关系。</div>
            </div>
            <aside className="network-aside"><span className="panel-kicker">DISHES IN COMMON</span><h3>{networkMain}<br/><em>的同席菜谱</em></h3><p>以下菜品包含所选食材与图谱中高亮的搭档。</p>
              <div className="shared-dish-list">{dishes.filter((dish) => (dish.ingredients_list || []).includes(networkMain)).slice(0, 6).map((dish) => <button key={dish['菜名']} onClick={() => setActive(dish)}><img src={encodeURI(imagePath(dish) || '')} alt={dish['菜名']} onError={(event) => { event.currentTarget.hidden = true; }}/><span><b>{dish['菜名']}</b><small>{dish['省份']} · {(dish.ingredients_list || []).length} 味</small></span><ArrowUpRight size={15}/></button>)}</div>
            </aside>
          </div>
        </section>}

        {page === 'lab' && <section className="page-section lab-page">
          <div className="section-head"><div><div className="eyebrow"><span/> THE FLAVOR WORKSHOP</div><h2>把食材交给<span>这一罐山海。</span></h2><p>拖入食材剪纸，或轻点选择。每一步候选都来自真实菜谱共现。</p></div><div className="stat-block"><strong>{String(picked.length).padStart(2, '0')}</strong><small>味食入罐</small></div></div>
          <div className="lab-layout">
            <section className="ingredient-picker"><div className="picker-heading"><div><span className="panel-kicker">{picked.length ? 'NEXT INGREDIENTS' : 'CHOOSE YOUR FIRST FLAVOR'}</span><h3>{picked.length ? '下一味，循菜谱而来' : '挑一味，作为开篇'}</h3></div><span className="candidate-count">{candidates.length} 种可选</span></div>
              <div className="ingredient-grid">{(showAll ? candidates : candidates.slice(0, 18)).map(([name], index) => <IngredientTile key={name} name={name} count={ingredientCount(name)} variant={index} selected={picked.includes(name)} onClick={() => toggleIngredient(name)} onDragStart={(event) => { draggedIngredient.current = name; event.dataTransfer.setData('text/plain', name); }} onPointerDown={() => { draggedIngredient.current = name; pointerDropHandled.current = false; }} onPointerUp={() => { if (draggedIngredient.current === name) draggedIngredient.current = ''; }}/>)}</div>
              {candidates.length > 18 && <button className="show-more" onClick={() => setShowAll(!showAll)}>{showAll ? '收起' : '展开其余食材'} <ArrowDown size={13}/></button>}
              {picked.length > 0 && <div className="candidate-note"><Sparkles size={14}/> 已从105道菜的真实食材表中缩小候选，只保留能与已选食材同菜出现的选项。</div>}
            </section>
            <section className="jar-column">
              <div className={'jar-stage' + (cooking ? ' is-cooking' : '') + (revealed ? ' is-open' : '')} onDragOver={(event) => event.preventDefault()} onDrop={dropIngredient} onPointerUp={() => { const name = draggedIngredient.current; if (name && !picked.includes(name) && candidates.some(([item]) => item === name)) { toggleIngredient(name); pointerDropHandled.current = true; } draggedIngredient.current = ''; }} aria-label="中式陶罐食材投放区">
                <div className="steam steam-one"/><div className="steam steam-two"/><div className="steam steam-three"/>
                <svg className="ceramic-jar" viewBox="0 0 360 340" aria-hidden="true">
                  <defs><linearGradient id="clay" x1="0" x2="1"><stop offset="0" stopColor="#713928"/><stop offset=".22" stopColor="#a8502f"/><stop offset=".56" stopColor="#c7774c"/><stop offset="1" stopColor="#743c2c"/></linearGradient><linearGradient id="lid" x1="0" x2="0" y2="1"><stop stopColor="#d5aa6d"/><stop offset="1" stopColor="#8a4a34"/></linearGradient></defs>
                  <ellipse cx="180" cy="293" rx="116" ry="18" fill="#5c4030" opacity=".14"/>
                  <path d="M93 112c-6 31-28 54-27 101 2 67 49 105 114 105s112-38 114-105c1-47-21-70-27-101Z" fill="url(#clay)" stroke="#603a2c" strokeWidth="5"/>
                  <ellipse cx="180" cy="111" rx="96" ry="21" fill="#e2bf8c" stroke="#754332" strokeWidth="5"/>
                  <path d="M93 113c22 18 151 18 174 0M75 197c37 27 174 27 210 0M107 280c37 18 109 19 146 0" fill="none" stroke="#e1b37a" strokeWidth="5" opacity=".75"/>
                  <path d="M143 214c19-8 56-8 75 0v46c-20 10-55 10-75 0Z" fill="#6d3b2c" opacity=".45"/><text x="180" y="247" textAnchor="middle" fill="#f2d4a2" fontFamily="serif" fontSize="27">山海</text>
                  <g className="jar-lid"><path d="M94 108c10-21 30-34 54-39h64c24 5 44 18 54 39-20 13-152 13-172 0Z" fill="url(#lid)" stroke="#70402f" strokeWidth="5"/><ellipse cx="180" cy="68" rx="25" ry="12" fill="#cb9a5f" stroke="#70402f" strokeWidth="4"/><path d="M165 60c0-17 30-17 30 0" fill="none" stroke="#70402f" strokeWidth="5" strokeLinecap="round"/></g>
                </svg>
                <div className="jar-ingredients">{picked.map((name, index) => <span key={name} style={{ '--ingredient-delay': index * 70 + 'ms' } as React.CSSProperties}><IngredientArt name={name} variant={index}/></span>)}</div>
                {!picked.length && <div className="jar-prompt"><span>DROP HERE</span><b>把一味食材<br/>轻放进陶罐</b><small>也可以点击左侧剪纸</small></div>}
                {picked.length > 0 && <div className="jar-picked">{picked.map((name) => <span key={name}>{name}</span>)}</div>}
                {cooking && <div className="cooking-seal"><Flame size={18}/> 文火慢炖</div>}
              </div>
              <div className="jar-actions"><button className="clear-btn" onClick={resetLab}>重新选味 <X size={13}/></button><span>{picked.length ? matchingDishes.length + ' 道菜谱相合' : '至少选择两味'}</span><button className="cook-btn" disabled={picked.length < 2 || !matchingDishes.length || cooking} onClick={cook}><Flame size={16}/>{cooking ? '正在成味…' : '合味开盅'}</button></div>
              {revealed && <div className="reveal-panel"><div className="reveal-heading"><span className="eyebrow"><span/> 成味揭晓</span><small>{matchingDishes.length} 道相合菜谱</small></div><div className="reveal-dishes">{matchingDishes.slice(0, 4).map((dish) => <button key={dish['菜名']} className="reveal-card" onClick={() => setActive(dish)}><img src={encodeURI(imagePath(dish) || '')} alt={dish['菜名']} onError={(event) => { event.currentTarget.hidden = true; }}/><span><b>{dish['菜名']}</b><small>{dish['省份']} · {dish['味型']}</small></span><ArrowUpRight size={14}/></button>)}</div></div>}
              {!revealed && picked.length > 0 && matchingDishes.length > 0 && <div className="match-hint"><Utensils size={15}/> 罐中食材已在 {matchingDishes.length} 道菜的记录中同席。合味后揭晓菜谱。</div>}
            </section>
          </div>
        </section>}

        {page === 'atlas' && <section className="page-section atlas-page"><div className="section-head"><div><div className="eyebrow"><span/> THE CULINARY ATLAS</div><h2>人间烟火<span>，尽在一席。</span></h2><p>以一张菜谱为引，翻阅风土、食材与火候留下的故事。</p></div><div className="stat-block"><strong>105</strong><small>道菜品档案</small></div></div>
          {atlasDish && <section className="atlas-feature" aria-label="逐味翻阅">
            <div className="atlas-feature-copy">
              <span className="panel-kicker">A DISH, HELD IN THE LIGHT</span>
              <span className="atlas-index">{String(Math.min(atlasIndex + 1, filteredDishes.length)).padStart(2, '0')} <i>/</i> {String(filteredDishes.length).padStart(3, '0')}</span>
              <h3>{atlasDish['菜名']}</h3>
              <p className="atlas-feature-meta">{atlasDish['省份']} · {atlasDish['城市']}<br/>{atlasDish['味型']}　/　{atlasDish['技法']}</p>
              <div className="atlas-ingredients"><span>这一味的食材</span><b>{(atlasDish.ingredients_list || []).join(' · ')}</b></div>
              <button className="text-link" onClick={() => setActive(atlasDish)}>翻开风物笺 <ArrowUpRight size={15}/></button>
            </div>
            <div className="atlas-feature-visual">
              <div className="atlas-photo-mat"><span className="atlas-photo-fallback">{atlasDish['菜名']}</span>
                <AnimatePresence mode="wait"><motion.img key={atlasDish['菜名']} src={encodeURI(imagePath(atlasDish) || '')} alt={atlasDish['菜名']} initial={{ opacity: 0, filter: 'blur(10px)', scale: 1.035 }} animate={{ opacity: 1, filter: 'blur(0)', scale: 1 }} exit={{ opacity: 0, filter: 'blur(8px)', scale: .985 }} transition={{ duration: .32 }} onError={(event) => { event.currentTarget.style.opacity = '0'; }}/></AnimatePresence>
              </div>
              <span className="atlas-photo-caption">{atlasDish['省份']} 风物　·　图鉴第 {String(Math.min(atlasIndex + 1, filteredDishes.length)).padStart(3, '0')} 页</span>
            </div>
            <div className="atlas-scrubber">
              <button type="button" aria-label="上一道菜" disabled={atlasIndex <= 0} onClick={() => setAtlasIndex((index) => Math.max(0, index - 1))}>‹</button>
              <div className="atlas-timeline">
                <div className="atlas-ticks" aria-hidden="true">{Array.from({ length: 37 }, (_, index) => <i key={index} className={index / 36 <= (filteredDishes.length > 1 ? atlasIndex / (filteredDishes.length - 1) : 0) ? 'is-passed' : ''}/>)}</div>
                <input aria-label="逐味翻阅菜品" type="range" min="0" max={Math.max(0, filteredDishes.length - 1)} step="1" value={Math.min(atlasIndex, Math.max(0, filteredDishes.length - 1))} onChange={(event) => setAtlasIndex(Number(event.target.value))}/>
                <div className="atlas-timeline-ends"><span>{filteredDishes[0]?.['菜名']}</span><span>{filteredDishes[filteredDishes.length - 1]?.['菜名']}</span></div>
              </div>
              <button type="button" aria-label="下一道菜" disabled={atlasIndex >= filteredDishes.length - 1} onClick={() => setAtlasIndex((index) => Math.min(filteredDishes.length - 1, index + 1))}>›</button>
            </div>
          </section>}
          <div className="filters"><label className="searchbox"><Search size={16}/><input aria-label="搜索菜名、食材、城市" placeholder="搜索菜名、食材、城市…" value={query} onChange={(event) => setQuery(event.target.value)}/></label><select aria-label="按省份筛选" value={province} onChange={(event) => setProvince(event.target.value)}>{provinces.map((value) => <option key={value}>{value}</option>)}</select><select aria-label="按味型筛选" value={flavor} onChange={(event) => setFlavor(event.target.value)}>{flavors.map((value) => <option key={value}>{value}</option>)}</select><span><SlidersHorizontal size={14}/> {filteredDishes.length} 道结果</span></div>
          <div className="dish-grid">{filteredDishes.map((dish, index) => <motion.button layout className="dish-card" key={dish['菜名']} onClick={() => setActive(dish)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * .012, .22) }}><div className="dish-image"><img src={encodeURI(imagePath(dish) || '')} alt={dish['菜名']} loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }}/><span>{dish['省份']}</span><i><ArrowUpRight size={17}/></i></div><div className="dish-info"><h3>{dish['菜名']}</h3><p>{dish['城市']}　/　{dish['味型']}</p><small>{dish['技法']}</small></div></motion.button>)}</div>
        </section>}
      </motion.div>
    </AnimatePresence></main>

    <footer><div className="footer-brand">山海食集 <span>SHAN HAI FOOD ATLAS</span></div><p>以食为引，循味而行。<br/>让每一道菜，都有自己的山海故事。</p><div>DATA ARCHIVE · 105 DISHES · 45 ROUTE NODES</div></footer>
    <AnimatePresence>{active && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActive(null)}><motion.div className="dish-modal" initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 18, opacity: 0 }} onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setActive(null)} aria-label="关闭"><X/></button><img className="modal-photo" src={encodeURI(imagePath(active) || '')} alt={active['菜名']} onError={(event) => { event.currentTarget.hidden = true; }}/><div className="modal-content"><div className="eyebrow"><span/> DISH ARCHIVE / {active['省份']}</div><h2>{active['菜名']}</h2><div className="modal-meta">{active['省份']} · {active['城市']}　/　{active['味型']}　/　{active['技法']}</div><p>{active['介绍'] || '这道菜的详细介绍尚未收录。'}</p><div className="modal-ingredients"><b>主要食材</b><div>{(active.ingredients_list || []).map((name: string) => <span key={name}>{name}</span>)}</div></div><button className="text-link" onClick={() => { setPicked(active.ingredients_list || []); setRevealed(false); setActive(null); navigateTo('lab'); }}>把这些食材放进陶罐 <ArrowUpRight size={15}/></button></div></motion.div></motion.div>}</AnimatePresence>
  </div>;
}

export default App;


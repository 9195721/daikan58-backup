import { useState, useRef } from 'react';
import { X, Upload, FileText, AlertCircle, CheckCircle2, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Property } from '../data/mockData';

interface Props {
  onImport: (properties: Omit<Property, 'id'>[]) => void;
  onClose: () => void;
}

const DISTRICTS = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'];
const TYPES: Property['type'][] = ['二手房', '商铺', '租商铺', '租房'];
const BUILDING_TYPES: Property['buildingType'][] = ['电梯房', '步梯房'];
const ORIENTATIONS = ['东', '南', '西', '北', '东南', '东北', '西南', '西北', '南北', '东西'];
const DECORATIONS = ['毛坯', '简装', '精装', '豪装'];

// CSV列定义：序号从1开始
const CSV_HEADERS = [
  { label: '标题*', key: 'title', required: true },
  { label: '类型*', key: 'type', required: true, options: TYPES },
  { label: '区域*', key: 'district', required: true, options: DISTRICTS },
  { label: '小区*', key: 'community', required: true },
  { label: '价格(万)', key: 'price', required: false },
  { label: '月租金(元)', key: 'unitPrice', required: false },
  { label: '面积(㎡)*', key: 'area', required: true },
  { label: '户型*', key: 'rooms', required: true },
  { label: '楼层', key: 'floor', required: false },
  { label: '总楼层', key: 'totalFloor', required: false },
  { label: '楼栋类型', key: 'buildingType', required: false, options: BUILDING_TYPES },
  { label: '朝向', key: 'orientation', required: false, options: ORIENTATIONS },
  { label: '装修', key: 'decoration', required: false, options: DECORATIONS },
  { label: '建成年', key: 'yearBuilt', required: false },
  { label: '标签(逗号分隔)', key: 'tags', required: false },
  { label: '描述', key: 'desc', required: false },
  { label: '经纪人', key: 'agentName', required: false },
  { label: '联系电话', key: 'agentPhone', required: false },
];

function normalize(val: string): string {
  return (val || '').trim();
}

function toNum(val: string): number {
  const n = parseFloat(normalize(val).replace(/[^\d.]/g, ''));
  return isNaN(n) ? 0 : n;
}

function normalizeEnum<T extends string>(val: string, options: T[]): T {
  const v = normalize(val);
  const found = options.find(o => o === v || o.startsWith(v) || v.startsWith(o));
  return found || options[0];
}

function parseRow(line: string): Record<string, string> {
  const cols: string[] = [];
  let current = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuote = !inQuote;
    } else if ((ch === '\t' || ch === ',') && !inQuote) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = parseRow(lines[0]);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseRow(lines[i]);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] || '';
    });
    rows.push(obj);
  }
  return rows;
}

interface ParsedRow {
  title: string;
  type: Property['type'];
  district: string;
  community: string;
  price: number;
  unitPrice: number;
  area: number;
  rooms: string;
  floor: string;
  totalFloor: number;
  buildingType: Property['buildingType'];
  orientation: string;
  decoration: string;
  yearBuilt: number;
  tags: string[];
  images: string[];
  desc: string;
  agentName: string;
  agentPhone: string;
  _errors: string[];
}

function buildParsedRow(raw: Record<string, string>): ParsedRow {
  const errors: string[] = [];
  const title = normalize(raw['标题'] || raw['title']);
  const typeRaw = normalize(raw['类型'] || raw['type'] || '二手房');
  const districtRaw = normalize(raw['区域'] || raw['district'] || '船营区');
  const communityRaw = normalize(raw['小区'] || raw['community']);
  const priceRaw = normalize(raw['价格(万)'] || raw['price'] || raw['价格'] || '0');
  const unitPriceRaw = normalize(raw['月租金(元)'] || raw['unitPrice'] || raw['月租金'] || '0');
  const areaRaw = normalize(raw['面积(㎡)'] || raw['area'] || raw['面积'] || '0');
  const roomsRaw = normalize(raw['户型'] || raw['rooms']);
  const floorRaw = normalize(raw['楼层'] || raw['floor'] || '');
  const totalFloorRaw = normalize(raw['总楼层'] || raw['totalFloor'] || '0');
  const buildingTypeRaw = normalize(raw['楼栋类型'] || raw['buildingType'] || '电梯房');
  const orientationRaw = normalize(raw['朝向'] || raw['orientation'] || '南北');
  const decorationRaw = normalize(raw['装修'] || raw['decoration'] || '精装');
  const yearBuiltRaw = normalize(raw['建成年'] || raw['yearBuilt'] || String(new Date().getFullYear()));
  const tagsRaw = normalize(raw['标签(逗号分隔)'] || raw['tags'] || '');
  const descRaw = normalize(raw['描述'] || raw['desc'] || '');
  const agentNameRaw = normalize(raw['经纪人'] || raw['agentName'] || '');
  const agentPhoneRaw = normalize(raw['联系电话'] || raw['agentPhone'] || '');

  // 校验必填
  if (!title) errors.push('标题不能为空');
  if (!communityRaw) errors.push('小区不能为空');
  if (!roomsRaw) errors.push('户型不能为空');
  const area = toNum(areaRaw);
  if (area <= 0) errors.push('面积必须大于0');

  // 类型判断：租房/租商铺用月租金，其他用万
  let type: Property['type'] = '二手房';
  if (typeRaw.includes('租')) {
    type = typeRaw.includes('商铺') ? '租商铺' : '租房';
  } else if (typeRaw.includes('商铺')) {
    type = '商铺';
  }

  // 价格处理：租房/租商铺 price 存月租金（与 PropertyForm 一致），unitPrice 也存月租金（兼容字段）
  const isRent = type === '租房' || type === '租商铺';
  const price = isRent ? toNum(unitPriceRaw) : toNum(priceRaw);
  const unitPrice = isRent
    ? toNum(unitPriceRaw)
    : (area > 0 ? Math.round((toNum(priceRaw) * 10000) / area) : 0);

  // 区域合法性
  let district = districtRaw;
  if (!DISTRICTS.includes(district)) {
    district = '船营区'; // 默认兜底
    errors.push(`区域"${districtRaw}"不在列表中，已默认设为船营区`);
  }

  // 朝向
  let orientation = orientationRaw;
  if (!ORIENTATIONS.includes(orientation)) {
    orientation = '南北';
    errors.push(`朝向"${orientationRaw}"无效，已默认设为南北`);
  }

  // 装修
  let decoration = decorationRaw;
  if (!DECORATIONS.includes(decoration)) {
    decoration = '精装';
  }

  // 楼栋类型
  let buildingType: Property['buildingType'] = '电梯房';
  if (buildingTypeRaw.includes('步')) buildingType = '步梯房';

  return {
    title: title || `${communityRaw} 房源`,
    type,
    district,
    community: communityRaw,
    price,
    unitPrice,
    area,
    rooms: roomsRaw,
    floor: floorRaw,
    totalFloor: toNum(totalFloorRaw),
    buildingType,
    orientation,
    decoration,
    yearBuilt: toNum(yearBuiltRaw) || new Date().getFullYear(),
    tags: tagsRaw ? tagsRaw.split(/[,，]/).map(t => t.trim()).filter(Boolean) : [],
    images: [],
    desc: descRaw,
    agentName: agentNameRaw,
    agentPhone: agentPhoneRaw,
    _errors: errors,
  };
}

function parsedToProperty(row: ParsedRow): Omit<Property, 'id'> {
  return {
    title: row.title,
    type: row.type,
    district: row.district,
    community: row.community,
    price: row.price,
    unitPrice: row.unitPrice,
    area: row.area,
    rooms: row.rooms,
    floor: row.floor,
    totalFloor: row.totalFloor,
    buildingType: row.buildingType,
    orientation: row.orientation,
    decoration: row.decoration,
    yearBuilt: row.yearBuilt,
    tags: row.tags,
    images: row.images,
    desc: row.desc,
    agentName: row.agentName,
    agentPhone: row.agentPhone,
    priceUnit: row.type === '租房' || row.type === '租商铺' ? '元/月' : '万',
    city: '吉林市',
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export default function BatchImportModal({ onImport, onClose }: Props) {
  const [rawCSV, setRawCSV] = useState('');
  const [parsed, setParsed] = useState<ParsedRow[]>([]);
  const [showCSV, setShowCSV] = useState(false);
  const [imported, setImported] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseText = (text: string) => {
    const rows = parseCSV(text);
    const parsedRows = rows.map(r => buildParsedRow(r));
    setParsed(parsedRows);
    setRawCSV(text);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target?.result as string;
      parseText(text);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text');
    parseText(text);
  };

  const handleImport = () => {
    if (parsed.length === 0) return;
    const valid = parsed.filter(r => r._errors.length === 0);
    const toImport = valid.map(parsedToProperty);
    onImport(toImport);
    setImported(true);
  };

  const validCount = parsed.filter(r => r._errors.length === 0).length;
  const errorCount = parsed.length - validCount;
  const previewRows = previewExpanded ? parsed : parsed.slice(0, 5);

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-800">批量导入房源</h2>
            <p className="text-xs text-gray-500 mt-0.5">支持 CSV 格式（Excel 另存为 CSV），直接粘贴或上传文件</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {imported ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <CheckCircle2 size={64} className="text-green-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 mb-2">导入成功！</h3>
            <p className="text-gray-500">已成功导入 <span className="font-bold text-primary-600">{validCount}</span> 条房源</p>
            {errorCount > 0 && (
              <p className="text-amber-600 text-sm mt-1">另有 {errorCount} 条因数据不完整被跳过</p>
            )}
            <button
              onClick={onClose}
              className="mt-6 px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              完成
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">

            {/* CSV模板说明 */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText size={16} className="text-blue-600" />
                <h4 className="text-sm font-bold text-blue-800">CSV 格式说明</h4>
              </div>
              <div className="text-xs text-blue-700 space-y-1">
                <p>• 第一行为表头，列名必须包含：<code className="bg-blue-100 px-1 rounded">标题、类型、区域、小区、面积(㎡)、户型</code></p>
                <p>• 类型可选：二手房 / 商铺 / 租商铺 / 租房（租=月租金，其他=万元）</p>
                <p>• 区域可选：船营区、昌邑区、龙潭区、丰满区、高新区、经开区、舒兰市、磐石市、蛟河市</p>
                <p>• 用 Excel 打开后，另存为 CSV（逗号分隔）或 TSV（Tab 分隔）均可</p>
              </div>
              <button
                onClick={() => {
                  const csv = CSV_HEADERS.map(h => h.label).join(',');
                  const example = [
                    '示例房源 精装三居,二手房,船营区,江湾城,88,0,118.5,3室2厅2卫,中,26,电梯房,南北,精装,2015,VR看房;满五唯一,松花江景好房,张三,13800138000',
                    '解放路两居 低价出租,租房,昌邑区,昌邑小区,0,1500,75,2室1厅1卫,3,18,电梯房,南,精装,2010,拎包入住,近商圈交通方便,李四,13900001111',
                  ].join('\n');
                  const blob = new Blob([csv + '\n' + example], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'daikan导入模板.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="mt-3 px-4 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors"
              >
                下载 CSV 模板
              </button>
            </div>

            {/* 上传区域 */}
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-primary-400 transition-colors">
              <Upload size={32} className="mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600 mb-3">点击上传 CSV 文件</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
              >
                选择文件
              </button>
              <p className="text-xs text-gray-400 mt-2">或直接粘贴 CSV 内容</p>
            </div>

            {/* 粘贴区 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold text-gray-700">或粘贴 CSV 内容</h4>
                <button
                  onClick={() => setShowCSV(v => !v)}
                  className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1"
                >
                  {showCSV ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {showCSV ? '收起' : '展开'}
                </button>
              </div>
              {showCSV && (
                <textarea
                  ref={textareaRef}
                  value={rawCSV}
                  onChange={e => parseText(e.target.value)}
                  onPaste={handlePaste}
                  rows={8}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  placeholder="粘贴 CSV 内容，例如：&#10;标题,类型,区域,小区,价格(万),面积(㎡),户型&#10;示例房源 精装三居,二手房,船营区,江湾城,88,118.5,3室2厅2卫"
                />
              )}
            </div>

            {/* 解析预览 */}
            {parsed.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h4 className="text-sm font-bold text-gray-700">
                      预览（{parsed.length} 条）
                    </h4>
                    {validCount > 0 && (
                      <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 size={12} /> {validCount} 条有效
                      </span>
                    )}
                    {errorCount > 0 && (
                      <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                        <AlertCircle size={12} /> {errorCount} 条有错误
                      </span>
                    )}
                  </div>
                  {parsed.length > 5 && (
                    <button
                      onClick={() => setPreviewExpanded(v => !v)}
                      className="text-xs text-gray-500 hover:text-primary-600"
                    >
                      {previewExpanded ? '收起' : `查看全部 ${parsed.length} 条`}
                    </button>
                  )}
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 w-8">#</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">标题</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">类型</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">区域</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">小区</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">面积</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">价格</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, idx) => (
                        <tr key={idx} className={`border-t border-gray-100 ${row._errors.length > 0 ? 'bg-red-50' : ''}`}>
                          <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                          <td className="px-3 py-2 text-gray-800 max-w-[200px] truncate">{row.title}</td>
                          <td className="px-3 py-2">
                            <span className={`px-1.5 py-0.5 rounded text-xs ${
                              row.type === '租房' || row.type === '租商铺'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}>{row.type}</span>
                          </td>
                          <td className="px-3 py-2 text-gray-600">{row.district}</td>
                          <td className="px-3 py-2 text-gray-600">{row.community}</td>
                          <td className="px-3 py-2 text-gray-600">{row.area}㎡</td>
                          <td className="px-3 py-2 text-gray-600">
                            {row.type === '租房' || row.type === '租商铺'
                              ? `${row.unitPrice}元/月`
                              : `${row.price}万`}
                          </td>
                          <td className="px-3 py-2">
                            {row._errors.length === 0 ? (
                              <span className="text-green-600 flex items-center gap-1">
                                <CheckCircle2 size={12} /> OK
                              </span>
                            ) : (
                              <span className="text-red-500 flex items-center gap-1" title={row._errors.join('；')}>
                                <AlertCircle size={12} /> {row._errors[0]}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        {!imported && (
          <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 flex-shrink-0">
            <button onClick={onClose} className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors">
              取消
            </button>
            <button
              onClick={handleImport}
              disabled={validCount === 0}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Upload size={16} />
              确认导入 {validCount > 0 ? `（${validCount} 条）` : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

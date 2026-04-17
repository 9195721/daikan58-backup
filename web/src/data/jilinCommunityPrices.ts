// 吉林市小区房价数据（参考价，单位：元/㎡）
// 坐标系：高德地图坐标系

export interface CommunityPrice {
  name: string;
  district: string;      // 行政区
  lng: number;          // 经度（高德坐标）
  lat: number;          // 纬度（高德坐标）
  pricePerSqm: number;  // 元/㎡
  avgTotalPrice: number; // 套均总价（万元）
  rentalAvg: number;      // 月租金参考（元/月）
  buildYear: number;     // 建成年份
  tags: string[];        // 标签
}

export const PRICE_TIERS = [
  { label: '4000以下', min: 0, max: 4000, color: '#16a34a', bg: 'bg-green-100 text-green-800' },
  { label: '4000-5500', min: 4000, max: 5500, color: '#84cc16', bg: 'bg-lime-100 text-lime-800' },
  { label: '5500-7000', min: 5500, max: 7000, color: '#eab308', bg: 'bg-yellow-100 text-yellow-800' },
  { label: '7000-8500', min: 7000, max: 8500, color: '#f97316', bg: 'bg-orange-100 text-orange-800' },
  { label: '8500以上', min: 8500, max: Infinity, color: '#ef4444', bg: 'bg-red-100 text-red-800' },
];

export const DISTRICT_CENTERS: Record<string, [number, number]> = {
  '丰满区': [126.556, 43.816],
  '船营区': [126.544, 43.848],
  '昌邑区': [126.570, 43.862],
  '龙潭区': [126.562, 43.910],
  '高新区': [126.620, 43.835],
};

export const communities: CommunityPrice[] = [
  // ============ 丰满区 ============
  { name: '中海·悦江府', district: '丰满区', lng: 126.542, lat: 43.822, pricePerSqm: 9200, avgTotalPrice: 135, rentalAvg: 2800, buildYear: 2022, tags: ['品牌开发商', '江景', '精装'] },
  { name: '万科·松花江小镇', district: '丰满区', lng: 126.548, lat: 43.818, pricePerSqm: 8800, avgTotalPrice: 118, rentalAvg: 2500, buildYear: 2021, tags: ['万科物业', '低密度'] },
  { name: '中海·紫御江城', district: '丰满区', lng: 126.538, lat: 43.820, pricePerSqm: 8600, avgTotalPrice: 125, rentalAvg: 2400, buildYear: 2020, tags: ['中海物业', '近江'] },
  { name: '世贸·江锦公馆', district: '丰满区', lng: 126.550, lat: 43.815, pricePerSqm: 8200, avgTotalPrice: 110, rentalAvg: 2300, buildYear: 2023, tags: ['新盘', '精装'] },
  { name: '盈胜·嘉苑', district: '丰满区', lng: 126.555, lat: 43.812, pricePerSqm: 7500, avgTotalPrice: 95, rentalAvg: 2100, buildYear: 2019, tags: ['成熟小区'] },
  { name: '筑石·松花江畔', district: '丰满区', lng: 126.532, lat: 43.825, pricePerSqm: 7900, avgTotalPrice: 108, rentalAvg: 2200, buildYear: 2020, tags: ['江景', '品牌'] },
  { name: '金汇·翡翠湾', district: '丰满区', lng: 126.560, lat: 43.808, pricePerSqm: 8100, avgTotalPrice: 112, rentalAvg: 2350, buildYear: 2022, tags: ['高端', '近商圈'] },
  { name: '华润·幸福里', district: '丰满区', lng: 126.545, lat: 43.808, pricePerSqm: 8700, avgTotalPrice: 120, rentalAvg: 2600, buildYear: 2021, tags: ['华润物业', '精装'] },
  { name: '中海·御山府', district: '丰满区', lng: 126.562, lat: 43.816, pricePerSqm: 8400, avgTotalPrice: 115, rentalAvg: 2450, buildYear: 2023, tags: ['新盘', '山景'] },
  { name: '丰满区安置小区', district: '丰满区', lng: 126.565, lat: 43.810, pricePerSqm: 4200, avgTotalPrice: 45, rentalAvg: 1200, buildYear: 2015, tags: ['安置房', '低总价'] },
  { name: '嘉业·景程', district: '丰满区', lng: 126.548, lat: 43.826, pricePerSqm: 7800, avgTotalPrice: 105, rentalAvg: 2150, buildYear: 2019, tags: ['学区', '成熟'] },
  { name: '天润·城', district: '丰满区', lng: 126.558, lat: 43.820, pricePerSqm: 7300, avgTotalPrice: 98, rentalAvg: 2000, buildYear: 2018, tags: ['大社区'] },

  // ============ 船营区 ============
  { name: '中东·帕萨迪纳', district: '船营区', lng: 126.535, lat: 43.842, pricePerSqm: 7800, avgTotalPrice: 105, rentalAvg: 2100, buildYear: 2019, tags: ['商业配套', '品牌'] },
  { name: '龙华·御景', district: '船营区', lng: 126.548, lat: 43.838, pricePerSqm: 7200, avgTotalPrice: 92, rentalAvg: 1900, buildYear: 2018, tags: ['性价比'] },
  { name: '船营区教师花园', district: '船营区', lng: 126.540, lat: 43.850, pricePerSqm: 6800, avgTotalPrice: 82, rentalAvg: 1700, buildYear: 2016, tags: ['学区房', '花园'] },
  { name: '鸿博·御园', district: '船营区', lng: 126.532, lat: 43.845, pricePerSqm: 7400, avgTotalPrice: 95, rentalAvg: 2000, buildYear: 2020, tags: ['新盘'] },
  { name: '越西·金街', district: '船营区', lng: 126.538, lat: 43.840, pricePerSqm: 8100, avgTotalPrice: 110, rentalAvg: 2200, buildYear: 2021, tags: ['商业中心', '精装'] },
  { name: '松花江·壹号院', district: '船营区', lng: 126.542, lat: 43.835, pricePerSqm: 9500, avgTotalPrice: 140, rentalAvg: 3000, buildYear: 2022, tags: ['江景豪宅', '大平层'] },
  { name: '船营·大唐公馆', district: '船营区', lng: 126.550, lat: 43.843, pricePerSqm: 7600, avgTotalPrice: 98, rentalAvg: 2050, buildYear: 2020, tags: ['品牌'] },
  { name: '北极·嘉园', district: '船营区', lng: 126.528, lat: 43.848, pricePerSqm: 6500, avgTotalPrice: 75, rentalAvg: 1600, buildYear: 2017, tags: ['刚需'] },
  { name: '致和·南园', district: '船营区', lng: 126.536, lat: 43.852, pricePerSqm: 6200, avgTotalPrice: 68, rentalAvg: 1500, buildYear: 2015, tags: ['老小区', '位置好'] },
  { name: '德胜·御园', district: '船营区', lng: 126.545, lat: 43.846, pricePerSqm: 7000, avgTotalPrice: 88, rentalAvg: 1850, buildYear: 2019, tags: ['改善'] },
  { name: '北大街·新青年', district: '船营区', lng: 126.530, lat: 43.841, pricePerSqm: 7700, avgTotalPrice: 102, rentalAvg: 2080, buildYear: 2021, tags: ['年轻人', '新盘'] },

  // ============ 昌邑区 ============
  { name: '绿地·中央广场', district: '昌邑区', lng: 126.565, lat: 43.855, pricePerSqm: 8300, avgTotalPrice: 115, rentalAvg: 2350, buildYear: 2021, tags: ['商业综合体', '品牌'] },
  { name: '万达·华宅', district: '昌邑区', lng: 126.572, lat: 43.858, pricePerSqm: 8600, avgTotalPrice: 122, rentalAvg: 2500, buildYear: 2020, tags: ['万达物业', '精装'] },
  { name: '昌邑·金地·华章', district: '昌邑区', lng: 126.568, lat: 43.852, pricePerSqm: 7800, avgTotalPrice: 105, rentalAvg: 2100, buildYear: 2019, tags: ['学区', '品牌'] },
  { name: '通潭·东郡', district: '昌邑区', lng: 126.560, lat: 43.865, pricePerSqm: 6400, avgTotalPrice: 72, rentalAvg: 1550, buildYear: 2016, tags: ['老小区', '配套全'] },
  { name: '欣昌·嘉苑', district: '昌邑区', lng: 126.575, lat: 43.860, pricePerSqm: 7200, avgTotalPrice: 92, rentalAvg: 1950, buildYear: 2018, tags: ['成熟社区'] },
  { name: '昌邑·华业·玫瑰园', district: '昌邑区', lng: 126.558, lat: 43.850, pricePerSqm: 7500, avgTotalPrice: 100, rentalAvg: 2050, buildYear: 2020, tags: ['花园社区'] },
  { name: '江城·丽景', district: '昌邑区', lng: 126.580, lat: 43.856, pricePerSqm: 6900, avgTotalPrice: 80, rentalAvg: 1750, buildYear: 2017, tags: ['江景', '性价比'] },
  { name: '东昌·世家', district: '昌邑区', lng: 126.562, lat: 43.848, pricePerSqm: 7100, avgTotalPrice: 90, rentalAvg: 1880, buildYear: 2019, tags: ['改善'] },
  { name: '天北·名都', district: '昌邑区', lng: 126.570, lat: 43.864, pricePerSqm: 6700, avgTotalPrice: 78, rentalAvg: 1680, buildYear: 2018, tags: ['普通住宅'] },
  { name: '重庆路·太阳·现代居', district: '昌邑区', lng: 126.572, lat: 43.852, pricePerSqm: 8100, avgTotalPrice: 108, rentalAvg: 2200, buildYear: 2021, tags: ['商圈', '精装'] },
  { name: '昌邑·东滩花园', district: '昌邑区', lng: 126.585, lat: 43.862, pricePerSqm: 6200, avgTotalPrice: 65, rentalAvg: 1450, buildYear: 2014, tags: ['低密度', '老盘'] },

  // ============ 龙潭区 ============
  { name: '龙潭·瀚城国际', district: '龙潭区', lng: 126.558, lat: 43.912, pricePerSqm: 5800, avgTotalPrice: 65, rentalAvg: 1350, buildYear: 2017, tags: ['刚需', '工业配套'] },
  { name: '化工园·幸福里', district: '龙潭区', lng: 126.545, lat: 43.920, pricePerSqm: 4500, avgTotalPrice: 42, rentalAvg: 1050, buildYear: 2015, tags: ['厂区宿舍', '低总价'] },
  { name: '龙潭·新安小区', district: '龙潭区', lng: 126.570, lat: 43.908, pricePerSqm: 5200, avgTotalPrice: 55, rentalAvg: 1200, buildYear: 2016, tags: ['安置房'] },
  { name: '龙潭·东方·嘉园', district: '龙潭区', lng: 126.562, lat: 43.918, pricePerSqm: 5600, avgTotalPrice: 62, rentalAvg: 1300, buildYear: 2018, tags: ['普通住宅'] },
  { name: '龙潭·御景·天成', district: '龙潭区', lng: 126.575, lat: 43.905, pricePerSqm: 6000, avgTotalPrice: 70, rentalAvg: 1450, buildYear: 2020, tags: ['新盘', '环境好'] },
  { name: '龙潭·龙华·雅居', district: '龙潭区', lng: 126.550, lat: 43.910, pricePerSqm: 5400, avgTotalPrice: 58, rentalAvg: 1250, buildYear: 2017, tags: ['性价比'] },
  { name: '乙烯·职工家园', district: '龙潭区', lng: 126.540, lat: 43.925, pricePerSqm: 3800, avgTotalPrice: 35, rentalAvg: 900, buildYear: 2012, tags: ['职工房', '低总价'] },
  { name: '龙潭·锦绣·江山', district: '龙潭区', lng: 126.568, lat: 43.915, pricePerSqm: 6200, avgTotalPrice: 75, rentalAvg: 1550, buildYear: 2021, tags: ['江景', '新盘'] },
  { name: '龙潭·公园·一号', district: '龙潭区', lng: 126.555, lat: 43.905, pricePerSqm: 5700, avgTotalPrice: 65, rentalAvg: 1380, buildYear: 2019, tags: ['公园旁'] },
  { name: '龙潭·创业·家园', district: '龙潭区', lng: 126.580, lat: 43.920, pricePerSqm: 4900, avgTotalPrice: 48, rentalAvg: 1100, buildYear: 2016, tags: ['刚需'] },

  // ============ 高新区 ============
  { name: '高新·君园', district: '高新区', lng: 126.615, lat: 43.832, pricePerSqm: 7800, avgTotalPrice: 105, rentalAvg: 2150, buildYear: 2021, tags: ['科技园', '精装'] },
  { name: '紫光·绅苑', district: '高新区', lng: 126.622, lat: 43.828, pricePerSqm: 8200, avgTotalPrice: 112, rentalAvg: 2300, buildYear: 2022, tags: ['紫光物业', '新盘'] },
  { name: '吉林ONE·江山', district: '高新区', lng: 126.618, lat: 43.838, pricePerSqm: 8500, avgTotalPrice: 118, rentalAvg: 2450, buildYear: 2023, tags: ['地标', '高端'] },
  { name: '高新·雅居', district: '高新区', lng: 126.625, lat: 43.840, pricePerSqm: 7600, avgTotalPrice: 98, rentalAvg: 2050, buildYear: 2020, tags: ['科技园客群'] },
  { name: '深圳街·科技·家园', district: '高新区', lng: 126.620, lat: 43.835, pricePerSqm: 7200, avgTotalPrice: 92, rentalAvg: 1950, buildYear: 2019, tags: ['配套完善'] },
  { name: '盈胜·学府', district: '高新区', lng: 126.630, lat: 43.830, pricePerSqm: 8000, avgTotalPrice: 108, rentalAvg: 2200, buildYear: 2022, tags: ['学区', '精装'] },
  { name: '高新·创业中心·公馆', district: '高新区', lng: 126.628, lat: 43.836, pricePerSqm: 7400, avgTotalPrice: 95, rentalAvg: 2000, buildYear: 2020, tags: ['商务', '公寓'] },
  { name: '江畔·明珠', district: '高新区', lng: 126.612, lat: 43.842, pricePerSqm: 7000, avgTotalPrice: 88, rentalAvg: 1850, buildYear: 2019, tags: ['江景'] },
  { name: '高新·宜家', district: '高新区', lng: 126.635, lat: 43.834, pricePerSqm: 7700, avgTotalPrice: 102, rentalAvg: 2100, buildYear: 2021, tags: ['刚需改善'] },
  { name: '硅谷·印象', district: '高新区', lng: 126.640, lat: 43.828, pricePerSqm: 8400, avgTotalPrice: 115, rentalAvg: 2350, buildYear: 2023, tags: ['科技精英', '精装'] },
  { name: '高新·宜景', district: '高新区', lng: 126.608, lat: 43.838, pricePerSqm: 6800, avgTotalPrice: 82, rentalAvg: 1750, buildYear: 2018, tags: ['成熟小区'] },
  { name: '东山·学府嘉苑', district: '高新区', lng: 126.650, lat: 43.820, pricePerSqm: 7500, avgTotalPrice: 98, rentalAvg: 2050, buildYear: 2021, tags: ['学区', '新盘'] },
];

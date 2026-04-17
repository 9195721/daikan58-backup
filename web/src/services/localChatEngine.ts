/**
 * 本地智能问答引擎
 * 基于本地数据回答常见问题，复杂问题转接人工客服
 */

import {
  readLocalData,
  readLocalDataAsync,
  searchProperties,
  formatPropertiesForAI,
  getDistrictStats,
  parsePrice,
  type SiteData,
} from './readLocalData';

// 问答模式定义
interface ChatPattern {
  // 匹配关键词（任一匹配即触发）
  keywords: string[];
  // 排除关键词（包含则不触发）
  excludeKeywords?: string[];
  // 处理函数
  handler: (query: string, data: SiteData) => string;
  // 优先级（数字越小优先级越高）
  priority: number;
}

/**
 * 智能问答引擎
 */
export class LocalChatEngine {
  private data: SiteData;

  constructor() {
    this.data = readLocalData();
  }

  /**
   * 刷新数据（从 COS 异步加载最新数据）
   */
  async refresh() {
    this.data = await readLocalDataAsync();
  }

  /**
   * 处理用户问题
   */
  process(query: string): { answer: string; needsHuman: boolean } {
    const lowerQuery = query.toLowerCase().trim();

    // 遍历所有问答模式
    for (const pattern of this.patterns.sort((a, b) => a.priority - b.priority)) {
      if (this.matchPattern(lowerQuery, pattern)) {
        const answer = pattern.handler(query, this.data);
        return { answer, needsHuman: false };
      }
    }

    // 没有匹配的模式，尝试智能搜索
    const searchResult = this.smartSearch(lowerQuery);
    if (searchResult) {
      return { answer: searchResult, needsHuman: false };
    }

    // 无法回答，需要人工
    return {
      answer: this.fallbackAnswer(),
      needsHuman: true,
    };
  }

  /**
   * 检查是否匹配模式
   */
  private matchPattern(query: string, pattern: ChatPattern): boolean {
    // 检查排除关键词
    if (pattern.excludeKeywords) {
      for (const exclude of pattern.excludeKeywords) {
        if (query.includes(exclude)) {
          return false;
        }
      }
    }

    // 检查匹配关键词
    for (const keyword of pattern.keywords) {
      if (query.includes(keyword)) {
        return true;
      }
    }

    return false;
  }

  /**
   * 智能搜索
   */
  private smartSearch(query: string): string | null {
    // 提取区域关键词
    const districts = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'];
    const foundDistrict = districts.find(d => query.includes(d));

    // 提取类型关键词
    let type: string | undefined;
    if (query.includes('二手房') || query.includes('买房') || query.includes('出售')) {
      type = '二手房';
    } else if (query.includes('租房') || query.includes('出租')) {
      type = '租房';
    } else if (query.includes('新房')) {
      type = '新房';
    }

    // 搜索房源
    const results = searchProperties(query, type);

    if (results.length > 0) {
      const districtText = foundDistrict ? `${foundDistrict}的` : '';
      const typeText = type || '房产';
      const header = `根据您的需求，为您找到 ${results.length} 套${districtText}${typeText}：\n\n`;
      return header + formatPropertiesForAI(results, 3);
    }

    return null;
  }

  /**
   * 无法回答时的回复
   */
  private fallbackAnswer(): string {
    return `抱歉，我暂时无法回答您的问题 😅

**您可以尝试：**
• 告诉我您想找的区域（如：丰满区）
• 告诉我房屋类型（如：二手房、租房）
• 告诉我预算范围

**或者：**
• 直接拨打客服电话：**18686321666**
• 填写登记表单，我们会尽快联系您

请问还有其他可以帮到您的吗？`;
  }

  // 问答模式列表
  private patterns: ChatPattern[] = [
    // 1. 问候语
    {
      keywords: ['你好', 'hi', 'hello', '嗨', '您好', '在吗', '在嘛', '开场白'],
      handler: () => `您好！我是安安 😊

很高兴为您服务！请问有什么可以帮到您？

您可以问我：
• "丰满区有哪些二手房？"
• "租房价格多少？"
• "我想在昌邑区买房"
• "各区最新房价"

或者直接拨打客服电话：**18686321666**`,
      priority: 1,
    },

    // 2. 统计类问题 - 总房源数
    {
      keywords: ['有多少', '多少套', '总房源', '总共', '一共多少'],
      excludeKeywords: ['价格', '房价', '平米', '单价'],
      handler: (_, data) => {
        return `目前安鑫看房吉林平台共有：

📊 **房源统计**
• 二手房/新房：**${data.stats.saleProperties}** 套
• 租房：**${data.stats.rentProperties}** 套
• 合计：**${data.stats.totalProperties}** 套房源

📈 **登记情况**
• 房主登记：**${data.stats.totalOwners}** 条
• 客户需求：**${data.stats.totalBuyers}** 条

数据实时更新中，需要我帮您推荐房源吗？`;
      },
      priority: 10,
    },

    // 3. 区域房源查询
    {
      keywords: ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市'],
      handler: (query, data) => {
        const district = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区', '舒兰市', '磐石市', '蛟河市']
          .find(d => query.includes(d)) || '';

        const saleProps = data.properties.filter(p =>
          p.district === district && (p.type === '二手房' || p.type === '新房' || p.type === '新楼盘')
        );
        const rentProps = data.properties.filter(p =>
          p.district === district && p.type === '租房'
        );

        let response = `**${district}房源情况**\n\n`;

        if (saleProps.length > 0) {
          response += `🏠 **二手房/新房**：${saleProps.length} 套\n`;
          response += formatPropertiesForAI(saleProps, 3);
        } else {
          response += `🏠 **二手房/新房**：暂无在售房源\n`;
        }

        if (rentProps.length > 0) {
          response += `\n🔑 **租房**：${rentProps.length} 套\n`;
          response += formatPropertiesForAI(rentProps, 2);
        } else {
          response += `\n🔑 **租房**：暂无出租房源\n`;
        }

        response += `\n\n需要了解更多详情，请拨打客服电话：**18686321666**`;
        return response;
      },
      priority: 20,
    },

    // 4. 二手房/买房
    {
      keywords: ['二手房', '买房', '购房', '买二手房', '找二手房'],
      excludeKeywords: ['区域', '区'],
      handler: (_, data) => {
        const props = data.properties.filter(p => p.type === '二手房');
        if (props.length === 0) {
          return '目前暂无二手房信息，详情请咨询客服。';
        }
        return `为您推荐 **${props.length}** 套二手房：\n\n${formatPropertiesForAI(props, 5)}`;
      },
      priority: 30,
    },

    // 5. 租房
    {
      keywords: ['租房', '出租', '租房子', '找租房'],
      excludeKeywords: ['新房'],
      handler: (_, data) => {
        const props = data.properties.filter(p => p.type === '租房');
        if (props.length === 0) {
          return '目前暂无租房信息，详情请咨询客服。';
        }
        return `为您推荐 **${props.length}** 套租房：\n\n${formatPropertiesForAI(props, 5)}`;
      },
      priority: 30,
    },

    // 6. 新房
    {
      keywords: ['新房', '新楼盘', '新开楼盘'],
      handler: (_, data) => {
        const props = data.properties.filter(p => p.type === '新房' || p.type === '新楼盘');
        if (props.length === 0) {
          return '目前暂无新房信息，详情请咨询客服。';
        }
        return `为您推荐 **${props.length}** 个新楼盘：\n\n${formatPropertiesForAI(props, 5)}`;
      },
      priority: 30,
    },

    // 7. 价格/房价
    {
      keywords: ['价格', '房价', '多少钱', '便宜', '实惠', '价位', '均价', '平均价格'],
      handler: (query, data) => {
        // 检查是否问特定区域
        const district = ['船营区', '昌邑区', '龙潭区', '丰满区', '高新区', '经开区']
          .find(d => query.includes(d));

        const stats = getDistrictStats();

        if (district) {
          const districtStat = stats.find(s => s.district === district);
          if (districtStat) {
            return `**${district}房价参考**\n\n🏠 二手房均价：约 **${districtStat.avgPrice}** 万/套\n📊 在售房源：${districtStat.count} 套\n\n价格仅供参考，实际成交价以看房后为准。\n想了解具体房源？拨打客服：**18686321666**`;
          }
        }

        // 返回各区均价
        const topStats = stats.slice(0, 6);
        if (topStats.length === 0) {
          return '暂无房价数据，请联系客服获取最新报价。';
        }

        const priceList = topStats.map(s =>
          `• ${s.district}：约 ${s.avgPrice} 万/套 (${s.count}套)`
        ).join('\n');

        return `**吉林市各区二手房均价参考**\n\n${priceList}\n\n📊 平均价格：约 ${data.stats.averagePrice} 万/套\n\n💡 价格仅供参考，实际成交价以看房后为准。`;
      },
      priority: 40,
    },

    // 8. 户型
    {
      keywords: ['户型', '几室', '几厅', '几室几厅', '一室', '两室', '三室'],
      handler: (query, data) => {
        // 提取户型关键词
        let roomMatch = query.match(/(\d)室/);
        let roomFilter = roomMatch ? `${roomMatch[1]}室` : null;

        let props = data.properties.filter(p =>
          p.type === '二手房' || p.type === '租房'
        );

        if (roomFilter) {
          props = props.filter(p => p.rooms.includes(roomFilter!));
        }

        if (props.length === 0) {
          return `暂无${roomFilter || ''}户型房源，详情请咨询客服。`;
        }

        return `为您找到 **${props.length}** 套${roomFilter || ''}户型房源：\n\n${formatPropertiesForAI(props, 4)}`;
      },
      priority: 50,
    },

    // 9. 面积
    {
      keywords: ['面积', '平米', '平方', '多大'],
      handler: (query, data) => {
        // 提取面积范围
        const match = query.match(/(\d+)[-到](\d+)\s*(平米|平方|㎡|平方米)?/);
        let props = data.properties.filter(p =>
          p.type === '二手房' || p.type === '新房' || p.type === '新楼盘'
        );

        if (match) {
          const min = parseInt(match[1]);
          const max = parseInt(match[2]);
          props = props.filter(p => {
            const area = parseInt(p.area) || 0;
            return area >= min && area <= max;
          });
        }

        if (props.length === 0) {
          return '暂无符合条件的房源，请联系客服获取更多选择。';
        }

        return `为您找到 **${props.length}** 套${match ? `${match[1]}-${match[2]}平米` : ''}房源：\n\n${formatPropertiesForAI(props, 4)}`;
      },
      priority: 50,
    },

    // 10. 预算/多少钱
    {
      keywords: ['预算', '多少万', '多少钱', '价格范围', '总价'],
      handler: (query, data) => {
        // 提取预算范围
        const match = query.match(/(\d+)\s*[-到]\s*(\d+)\s*(万|元)?/);
        let props = data.properties.filter(p =>
          p.type === '二手房' || p.type === '新房' || p.type === '新楼盘'
        );

        if (match) {
          const min = parseInt(match[1]);
          const max = parseInt(match[2]);
          const unit = match[3] === '万' ? 1 : 0.0001; // 万元转换

          props = props.filter(p => {
            const price = parsePrice(p.price);
            const adjustedPrice = unit === 1 ? price : price * 0.0001;
            return adjustedPrice >= min && adjustedPrice <= max;
          });
        }

        if (props.length === 0) {
          return '暂无符合条件的房源，详情请拨打客服：**18686321666**';
        }

        return `为您找到 **${props.length}** 套${match ? `**${match[1]}-${match[2]}${match[3] || '万'}**价位` : ''}房源：\n\n${formatPropertiesForAI(props, 4)}`;
      },
      priority: 50,
    },

    // 11. 联系方式
    {
      keywords: ['电话', '联系方式', '怎么联系', '客服电话', '联系电话', '微信'],
      handler: () => `📞 **联系我们**

• 客服电话：**18686321666**
• 服务时间：9:00-18:00

💬 **其他方式：**
• 微信：留言咨询
• 网站登记：填写您的需求，我们会尽快联系您

有什么房产问题，欢迎随时咨询！`,
      priority: 5,
    },

    // 12. 登记/报名
    {
      keywords: ['登记', '报名', '留电话', '留联系方式', '我想买房', '我想租房', '我要卖房', '我要出租'],
      handler: (query) => {
        if (query.includes('买房') || query.includes('购房')) {
          return `🏠 **买房需求登记**

感谢您的信任！请告诉我们您的需求：

1. 期望区域（丰满区、船营区等）
2. 户型要求（几室几厅）
3. 预算范围
4. 联系方式

**您可以：**
• 拨打客服电话：**18686321666**
• 点击首页「租房买房登记」填写表单

我们的经纪人会根据您的需求为您匹配合适的房源！`;
        } else if (query.includes('卖房') || query.includes('出租')) {
          return `🏠 **房源登记**

感谢您选择安鑫！请告诉我们您的房源信息：

1. 小区名称
2. 户型面积
3. 期望价格
4. 联系方式

**您可以：**
• 拨打客服电话：**18686321666**
• 点击首页「房主租售登记」填写表单

我们会尽快安排专业经纪人与您联系！`;
        }
        return `📝 **登记服务**

我们提供以下登记服务：

• 🏠 **买房登记** - 告诉我们您的购房需求
• 🔑 **租房登记** - 告诉我们您的租房需求
• 🏘️ **卖房登记** - 登记您的出售房源
• 🔑 **出租登记** - 登记您的出租房源

**立即登记：**
拨打客服电话：**18686321666**
或点击首页相关按钮填写表单！`;
      },
      priority: 5,
    },

    // 13. 服务/优势
    {
      keywords: ['服务', '优势', '靠谱', '正规', '保证', '真实'],
      handler: () => `🏆 **安鑫看房吉林 服务保障**

✅ **真实房源认证**
所有房源均经过严格核验，拒绝虚假房源

✅ **专业经纪团队**
吉林市本地经纪人，熟悉各区行情

✅ **7×24 服务**
全天候在线解答，随时约看房

✅ **价格透明**
提供精准房价评估，辅助明智决策

✅ **全程陪同**
看房、签约、过户全程专业指导

---

📞 客服电话：**18686321666**
欢迎体验我们的服务！`,
      priority: 60,
    },

    // 14. 谢谢/感谢
    {
      keywords: ['谢谢', '感谢', '明白了', '好的', '知道了', '好的好的'],
      handler: () => `不客气！😊

很高兴能帮到您！如果还有其他问题，随时问我。

祝您早日找到满意的房子！🏠

---
📞 客服电话：**18686321666**`,
      priority: 1,
    },

    // 15. 各区概览
    {
      keywords: ['各区', '区域', '哪个区好', '区域介绍'],
      handler: (_, data) => {
        const stats = getDistrictStats();
        const districtInfo: Record<string, string> = {
          '船营区': '老城区核心，商业配套成熟',
          '昌邑区': '交通便利，适宜刚需购房',
          '丰满区': '新城区核心，房价较高但潜力大',
          '龙潭区': '工业老区，房价相对较低',
          '高新区': '科技新区，发展前景好',
          '经开区': '经济开发，商业潜力大',
        };

        const intro = stats.slice(0, 6).map(s => {
          const info = districtInfo[s.district] || '';
          return `**${s.district}**
${info}
均价约 ${s.avgPrice} 万/套 · ${s.count} 套在售`;
        }).join('\n\n');

        return `**吉林市热门区域概览**\n\n${intro}\n\n💡 各区特点不同，欢迎咨询客服帮您分析！\n📞 **18686321666**`;
      },
      priority: 45,
    },

    // 16. 热门小区
    {
      keywords: ['小区', '热门', '哪个好', '推荐小区'],
      handler: (_, data) => {
        if (data.communities.length === 0) {
          return '暂无小区数据，请联系客服获取推荐。';
        }

        const top = data.communities.slice(0, 6).map(c =>
          `**${c.name}** (${c.district})
均价约 ${(c.avgPrice / 10000).toFixed(2)} 万/㎡ | ${c.totalHouses}套在售`
        ).join('\n\n');

        return `**吉林市热门小区推荐**\n\n${top}\n\n想了解更多？拨打客服：**18686321666**`;
      },
      priority: 45,
    },
  ];
}

/**
 * 创建问答引擎实例
 */
let engineInstance: LocalChatEngine | null = null;

export function getChatEngine(): LocalChatEngine {
  if (!engineInstance) {
    engineInstance = new LocalChatEngine();
    // 后台异步预加载 COS 真实数据（不影响首次同步返回）
    engineInstance.refresh().catch(console.warn);
  }
  return engineInstance;
}

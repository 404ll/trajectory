export const RECORDS = [
  ['cache','2026-11-27','工作','从页面缓存，理解数据的一致性','梳理列表、详情与推荐内容的依赖，为内容更新找到更准确的失效边界。',['后端与数据','系统设计'],'Codex'],
  ['agent','2026-11-26','工作','让 Agent 的工具调用有据可循','为工具输入增加结构约束，区分任务完成、执行失败和等待用户确认的状态。',['Agent 工程','工程质量'],'Claude'],
  ['request','2026-11-25','学习','沿着一次请求，走进服务端','从浏览器发出请求，到路由、权限、数据库与响应，画出完整的数据流。',['后端与数据','系统设计'],'Codex'],
  ['delivery','2026-11-24','工作','把功能做完，也把验证补上','为发布流程补充预览检查，区分代码完成、部署成功和线上结果。',['产品交付','工程质量'],'Codex'],
  ['promise','2026-11-23','学习','Promise 完成，不一定代表业务成功','比较 Promise.allSettled 的结果状态与业务返回值，梳理错误传播的边界。',['前端开发','工程质量'],'Claude'],
  ['schema','2026-11-21','学习','从一张表开始理解数据建模','为成长经历、周报和能力节点分别建立模型，保留原始证据与引用关系。',['后端与数据','系统设计'],'Codex'],
  ['mcp','2026-11-20','工作','把一次工作整理成 MCP 记录','设计 record_experience 的输入，保留来源、发生时间和幂等标识。',['Agent 工程','后端与数据'],'Codex'],
  ['retry','2026-11-19','工作','超时以后，什么时候值得重试','区分暂时失败、参数错误和重复写入，给重试加上明确边界。',['后端与数据','工程质量'],'Claude'],
  ['react','2026-11-18','工作','收拢组件的状态与职责','将共享状态放到真正需要的边界，减少组件之间隐含的数据传递。',['前端开发','工程质量'],'Codex'],
  ['reflection','2026-11-17','思考','不只问怎么改，也问为什么这样改','从修复一个错误，开始关注问题出现的条件、系统约束和方案的代价。',['系统设计','产品交付'],'Codex'],
  ['cache-first','2026-11-13','学习','第一次把缓存的生命周期讲清楚','理解命中、失效和重新生成，尝试用自己的话复述数据变化后的刷新过程。',['后端与数据','系统设计'],'Claude'],
  ['ui','2026-11-12','工作','给复杂信息一个清晰的阅读顺序','调整信息层级与阅读宽度，让主要行为自然出现，减少解释性的界面文案。',['前端开发','产品交付'],'Codex'],
  ['test','2026-11-10','学习','测试应该保护哪一种行为','从实现细节转向输入、输出与失败场景，避免测试只是重复代码。',['工程质量'],'Codex'],
  ['auth','2026-11-06','学习','谁能够读写这条数据','在接口边界区分登录、授权与数据归属，理解前端隐藏按钮的局限。',['后端与数据','系统设计'],'Claude'],
  ['first','2026-11-03','思考','开始把成长记录留在项目里','让每天的工作自动沉淀为可追溯的经历，减少额外填表与维护。',['产品交付','Agent 工程'],'Codex'],
  ...Array.from({length:25},(_,i)=>{
    const titles=['理解 React 组件的组合方式','梳理文件上传与处理链路','阅读一个接口的失败分支','为真实问题补充验证','记录一次技术方案的取舍','让异步状态更清晰','重新理解缓存与更新','为一个小功能完成交付'];
    const d=new Date(Date.UTC(2026,9,29-i*5));
    return ['history-'+i,d.toISOString().slice(0,10),i%3===0?'学习':i%3===1?'工作':'思考',titles[i%titles.length],'从实际项目中留下一次观察、实践和理解。',[['前端开发'],['后端与数据'],['工程质量'],['系统设计']][i%4],i%2?'Claude':'Codex'];
  })
].map(([id,date,type,title,summary,skills,source],i)=>({id,date,type,title,summary,skills,source,minutes:[35,50,80,120,45][i%5]}));

export const RECORD_MAP = new Map(RECORDS.map(r=>[r.id,r]));
export const SKILLS=[
 {id:'root',name:'Agent 全栈',stage:'成长方向',x:430,y:330,major:true,description:'用真实的项目，连接界面、数据、Agent 与产品交付。',records:['agent','delivery','request']},
 {id:'frontend',name:'前端开发',stage:'持续应用',x:202,y:142,major:true,description:'从页面实现，到组件组织、异步交互与信息表达。',records:['react','ui','promise']},
 {id:'backend',name:'后端与数据',stage:'正在实践',x:650,y:158,major:true,description:'开始理解 API、数据模型、权限与一致性，连接前端以外的系统。',records:['cache','request','schema']},
 {id:'agent',name:'Agent 工程',stage:'正在探索',x:710,y:366,major:true,description:'让模型通过结构化工具完成任务，并保留可靠的执行证据。',records:['agent','mcp','first']},
 {id:'quality',name:'工程质量',stage:'持续应用',x:555,y:552,major:true,description:'把验证、失败恢复和可维护性放进日常交付。',records:['delivery','retry','test']},
 {id:'systems',name:'系统设计',stage:'正在探索',x:267,y:553,major:true,description:'从局部实现走向请求链路、模块边界与数据依赖。',records:['cache','schema','reflection']},
 {id:'product',name:'产品交付',stage:'正在实践',x:136,y:345,major:true,description:'从完成开发，到确认功能被使用、效果得到验证。',records:['delivery','ui','first']},
 {id:'react',name:'React',x:90,y:96,parent:'frontend',records:['react']},
 {id:'async',name:'异步状态',x:328,y:74,parent:'frontend',records:['promise']},
 {id:'api',name:'API 设计',x:780,y:80,parent:'backend',records:['request','auth']},
 {id:'cache',name:'缓存一致性',x:508,y:76,parent:'backend',records:['cache','cache-first']},
 {id:'mcp',name:'MCP',x:820,y:470,parent:'agent',records:['mcp']},
 {id:'tools',name:'工具调用',x:805,y:273,parent:'agent',records:['agent']},
 {id:'test',name:'回归验证',x:677,y:641,parent:'quality',records:['test','delivery']},
 {id:'boundary',name:'系统边界',x:342,y:667,parent:'systems',records:['schema','reflection']}
];

const sections=[
 ['本周概览','这一周开始把零散的工程实践串联起来。工作不再只围绕页面效果，也开始触及接口、缓存、工具调用与验证边界。'],
 ['工作与交付','梳理内容页面的缓存依赖，细化更新后的失效范围。为 Agent 工具调用明确输入约束与执行状态，补充本地验证和预览检查。'],
 ['新接触的知识','数据一致性、依赖失效、结构化工具调用，以及 Promise 的执行状态与业务结果之间的区别。'],
 ['深入追问','缓存命中是否真的减少了网络请求？一个工具返回成功之后，如何判断任务确实完成？这些问题需要分别记录证据，不能合并成一句结论。'],
 ['知识再次相遇','月初接触的缓存生命周期，在这周变成了真实的依赖设计问题。理解从一个 API 的用法，延伸到了数据如何变化、变化又如何传播。'],
 ['工程判断','把列表、详情与推荐看作不同的读取依赖；保留原始资料与分析结果的区别；将本地通过、部署完成和线上结果分别验证。'],
 ['成长回看','开始愿意停下来追问原因，而不仅仅寻找一个可以运行的修改。对系统的理解还在建立，但已经能够描述问题的上下文与方案代价。'],
 ['还想弄懂的问题','如何为缓存失效链路建立端到端验证？Agent 重试时如何避免重复写入？怎样通过最少的人工干预，持续保留可信的成长证据？']
];
export const REPORTS=[
 {id:'w48',week:48,range:'11.23 — 11.29',date:'2026-11-23',title:'从局部修复，走向系统理解',summary:'缓存、工具调用，以及一次请求的完整旅程。',tags:['数据一致性','Agent 工程'],records:['cache','agent','request','delivery','promise'],sections},
 {id:'w47',week:47,range:'11.16 — 11.22',date:'2026-11-16',title:'让工具调用成为可靠的行动',summary:'从 MCP 记录到失败恢复，把过程保留下来。',tags:['MCP','失败恢复'],records:['schema','mcp','retry','react','reflection'],sections:sections.map(([t,b],i)=>[t,i===0?'围绕数据模型、MCP 接入与失败恢复进行了一轮实践。开始关心功能背后的状态，而不仅仅是一次调用的结果。':i===1?'设计成长经历的数据结构，尝试通过 MCP 自动提交记录，并明确重复请求和暂时失败的处理边界。':b])},
 {id:'w46',week:46,range:'11.09 — 11.15',date:'2026-11-09',title:'第一次，认真理解缓存的生命周期',summary:'把命中、失效和重新生成说清楚。',tags:['缓存','测试'],records:['cache-first','ui','test'],sections:sections.map(([t,b],i)=>[t,i===0?'从页面缓存问题出发，理解命中、失效与重新生成；同时改进界面信息层级，并重新思考测试应该验证的行为。':i===1?'完成界面阅读顺序的调整，整理缓存生命周期的学习笔记，并为核心行为补充回归验证。':b])},
 {id:'w45',week:45,range:'11.02 — 11.08',date:'2026-11-02',title:'把日常，留成可以回看的轨迹',summary:'从真实经历出发，开始记录。',tags:['成长记录','权限'],records:['auth','first'],sections:sections.map(([t,b],i)=>[t,i===0?'确定以真实工作与学习经历作为成长记录的来源，减少额外维护，同时了解登录、授权和数据归属的区别。':i===1?'梳理自动记录的基本流程，阅读接口权限校验，明确前端和服务端各自负责的边界。':b])}
];
export const reportMarkdown=r=>`# 2026 · W${r.week} ${r.title}\n\n${r.range}\n\n${r.sections.map(([t,b])=>`## ${t}\n\n${b}`).join('\n\n')}\n\n## 关联经历\n\n${r.records.map(id=>'- '+RECORD_MAP.get(id).title).join('\n')}\n`;

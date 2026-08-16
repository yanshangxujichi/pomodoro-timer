// 生成《关于商请调取邮政银行监控录像的协查函》
// 按党政机关公文格式(GB/T 9704-2012)排版:
//   标题: 二号方正小标宋(缺字体时自动替换, 可改宋体加粗)
//   正文: 三号仿宋_GB2312, 首行缩进2字符, 固定行距28磅
//   一级标题: 三号黑体
//   页面: A4, 上3.7cm 下3.5cm 左2.8cm 右2.6cm
// 占位符以 ×× 标注, 填写处见对话内说明。
const { Document, Packer, Paragraph, TextRun, AlignmentType } = require('docx');
const fs = require('fs');
const path = require('path');

const outPath = path.join(__dirname, '关于商请调取邮政银行监控录像的协查函.docx');

const FONT_BS = { name: '仿宋_GB2312', eastAsia: '仿宋_GB2312' }; // 正文三号仿宋
const FONT_HT = { name: '黑体', eastAsia: '黑体' };              // 一级标题黑体
const FONT_XBS = { name: '方正小标宋简体', eastAsia: '方正小标宋简体' }; // 标题小标宋

function makeParagraph(text, opts = {}) {
  const {
    align = AlignmentType.LEFT,
    indent = { firstLine: 640 }, // 首行缩进2字符(16pt×2=32pt=640 twips)
    font = FONT_BS,
    size = 32,                   // 三号 16pt = 32 half-points
    bold = false,
    line = 560,                  // 固定行距28磅
  } = opts;
  return new Paragraph({
    children: [new TextRun({ text, font, size, bold })],
    alignment: align,
    indent,
    spacing: { line, lineRule: 'exact', after: 0 },
  });
}

const children = [
  // 标题(居中, 二号小标宋)
  makeParagraph('××县公安局××派出所关于商请调取\n中国邮政储蓄银行××支行监控录像的函', {
    align: AlignmentType.CENTER,
    indent: null,
    font: FONT_XBS,
    size: 44, // 二号 22pt
    bold: true,
    line: 640,
  }),
  makeParagraph('', { indent: null, size: 20, line: 200 }), // 标题与主送机关间距

  // 主送机关(顶格)
  makeParagraph('中国邮政储蓄银行股份有限公司××县××支行:', { indent: null }),

  // 正文
  makeParagraph('我单位正在办理××××案(事)件(案件编号:××××),为查明案件事实,需调取贵行营业场所相关时段的监控录像。根据《中华人民共和国刑事诉讼法》第五十四条、《公安机关办理行政案件程序规定》的有关规定,特函请贵行予以协助。'),

  makeParagraph('一、调取时间范围:××××年××月××日××时××分至××时××分;', { font: FONT_HT }),

  makeParagraph('二、调取区域:贵行××支行(营业大厅、ATM自助服务区、出入口等);', { font: FONT_HT }),

  makeParagraph('三、调取内容:上述时段监控录像视频资料,用于案件调查取证。所调取的监控资料,我单位将依法妥善保管、严格保密,仅用于本案件办理,不作他用。', { font: FONT_HT }),

  makeParagraph('请贵行安排专人予以配合,将上述时段监控录像(含画面及时间戳)交由我单位经办民警现场拷贝,并填写《调取证据清单》签收确认。'),

  makeParagraph('特此函达,望予支持为盼。'),

  makeParagraph('', { indent: null, size: 20, line: 200 }),

  // 落款(右对齐)
  makeParagraph('××县公安局××派出所', {
    align: AlignmentType.RIGHT,
    indent: null,
    line: 560,
  }),
  makeParagraph('××××年××月××日', {
    align: AlignmentType.RIGHT,
    indent: null,
    line: 560,
  }),

  makeParagraph('', { indent: null, size: 20, line: 200 }),

  // 附注(联系人信息)
  makeParagraph('联系人:×××;联系电话:×××;警官证号:×××', { indent: null }),
];

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: FONT_BS, size: 32 },
      },
    },
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 }, // A4
        margin: { top: 2098, bottom: 1985, left: 1588, right: 1474 }, // 上3.7 下3.5 左2.8 右2.6 cm
      },
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log('DONE: ' + outPath);
});

// 与旧站保持一致：默认关闭页面错误遮罩，错误仍由浏览器报告到控制台。
process.env.ERROR_OVERLAY = process.env.ERROR_OVERLAY || 'none';
require('./cli')('dev', { monitor: true });

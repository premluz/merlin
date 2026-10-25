import base from './playwright.config';
export default { ...base, use: { ...base.use, baseURL: 'http://localhost:6011' }, webServer: { ...base.webServer, url: 'http://localhost:6011', command: 'echo reuse' } };

const OLD_NODE_ENV = process.env.NODE_ENV;
process.env.NODE_ENV = 'development';
const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
const choerodon = require('..');

describe('choerodon-ui/pro', () => {
  afterAll(() => {
    process.env.NODE_ENV = OLD_NODE_ENV;
    warnSpy.mockRestore();
  });
  it('exports modules correctly', () => {
    expect(Object.keys(choerodon).sort()).toMatchSnapshot();
  });

  it('should hint when import all components', () => {
    const warning = 'You are using a whole package of choerodon-ui/pro, please use https://www.npmjs.com/package/babel-plugin-import to reduce app bundle size.';
    if (process.env.LIB_DIR === 'es') {
      expect(warnSpy).not.toHaveBeenCalledWith(warning);
    } else {
      expect(warnSpy).toHaveBeenCalledWith(warning);
    }
  });
});

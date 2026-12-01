import { version } from 'react';
import { version as domVersion } from 'react-dom';

export { render } from '@testing-library/react';

beforeAll(() => {
  if (version.split('.')[0] !== '19' || domVersion !== version) {
    throw new Error(`Expected matching React 19 runtimes, got react@${version} and react-dom@${domVersion}`);
  }
});

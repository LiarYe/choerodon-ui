import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import IntlList from '../IntlList';
import mountTest from '../../../tests/helpers/mountTest';
import { getConfig } from '../../../components/configure';
import localeContext from '../../locale-context';

mountTest(() => <IntlList getConfig={getConfig} lang={localeContext.locale.lang} />);

describe('IntlList-pro', () => {
  it('renders IntlField correctly', () => {
    const { asFragment, getAllByRole } = render(<IntlList getConfig={getConfig} lang={localeContext.locale.lang} />);
    const inputs = getAllByRole('textbox');
    expect(inputs).toHaveLength(Object.keys(localeContext.supports).length);
    expect(inputs[0]).toHaveAttribute('name', localeContext.locale.lang);
    expect(asFragment()).toMatchSnapshot();
  });
});

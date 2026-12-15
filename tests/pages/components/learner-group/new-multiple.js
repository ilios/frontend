import {
  clickable,
  create,
  fillable,
  focusable,
  isPresent,
  isVisible,
  text,
  triggerable,
  value,
} from 'ember-cli-page-object';

const definition = {
  scope: '[data-test-learner-group-new-multiple]',
  save: clickable('[data-test-save]'),
  cancel: clickable('[data-test-cancel]'),
  isVisible: isVisible(),
  numberOfGroups: {
    scope: '[data-test-numgroups]',
    set: fillable('input'),
    focus: focusable('input'),
    submit: triggerable('keyup', 'input', { eventProperties: { key: 'Enter' } }),
    cancel: triggerable('keyup', 'input', { eventProperties: { key: 'Escape' } }),
    value: value('input'),
    hasError: isPresent('[data-test-number-of-groups-validation-error-message]'),
    error: text('[data-test-number-of-groups-validation-error-message]'),
  },
};

export default definition;
export const component = create(definition);

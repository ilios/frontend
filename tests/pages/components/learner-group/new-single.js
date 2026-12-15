import {
  clickable,
  create,
  fillable,
  isPresent,
  isVisible,
  property,
  text,
  triggerable,
} from 'ember-cli-page-object';

const definition = {
  scope: '[data-test-new-single-learner-group]',
  title: {
    scope: '[data-test-title]',
    set: fillable('input'),
    submit: triggerable('keyup', 'input', { eventProperties: { key: 'Enter' } }),
    cancel: triggerable('keyup', 'input', { eventProperties: { key: 'Escape' } }),
    hasError: isPresent('[data-test-title-validation-error-message]'),
    error: text('[data-test-title-validation-error-message]'),
  },
  save: clickable('.done'),
  cancel: clickable('.cancel'),
  isVisible: isVisible(),
  canFill: isVisible('[data-test-fill]'),
  willFill: property('checked', '[data-test-fill] input'),
  fillWithCohort: clickable('[data-test-fill]'),
  doNotFillWithCohort: clickable('[data-test-no-fill]'),
};

export default definition;
export const component = create(definition);

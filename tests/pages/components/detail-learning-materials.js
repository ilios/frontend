import {
  attribute,
  clickable,
  clickOnText,
  collection,
  create,
  fillable,
  isVisible,
  property,
  text,
  value,
} from 'ember-cli-page-object';

import { pageObjectFillInQuillEditor, pageObjectQuillEditorValue } from '../helpers';
import datePicker from './date-picker';
import items from './detail-learning-materials-item';
import search from './learningmaterial-search';
import meshManager from './mesh-manager';
import newLearningMaterial from './new-learningmaterial';
import timePicker from './time-picker';

const definition = {
  scope: '[data-test-detail-learning-materials]',
  title: text('[data-test-learningmaterials-header-title]'),
  search,
  createNew: clickable(
    '.detail-learningmaterials-actions [data-test-choose-material-type] [data-test-toggle]',
  ),
  pickNew: clickOnText(
    '.detail-learningmaterials-actions [data-test-choose-material-type] [data-test-item]',
  ),
  save: clickable('.actions [data-test-save]'),
  cancel: clickable('.actions [data-test-cancel]'),
  canCreateNew: isVisible('.detail-learningmaterials-actions [data-test-choose-material-type]'),
  canCollapse: isVisible('.detail-learningmaterials-actions .collapse-button'),
  canSort: isVisible('[data-test-sort-button]'),
  sort: clickable('[data-test-sort-button]'),
  materials: {
    scope: '[data-test-materials]',
    headers: collection('th'),
    items: collection('[data-test-detail-learning-materials-item]', items),
  },
  newLearningMaterial,
  manager: {
    scope: '.learningmaterial-manager',
    name: {
      scope: '[data-test-displayname] input',
    },
    nameValue: text('[data-test-displayname] span'),
    author: text('[data-test-original-author]'),
    description: {
      scope: '[data-test-description]',
      value: text(),
      update: pageObjectFillInQuillEditor('[data-test-html-editor]'),
      editorValue: pageObjectQuillEditorValue('[data-test-html-editor]'),
    },
    copyrightPermission: text('[data-test-copyrightpermission]'),
    copyrightRationale: text('[data-test-copyrightrationale]'),
    markedAccessible: property('checked', '[data-test-meets-accessibility-checkbox]'),
    markedAccessibleToggle: clickable('[data-test-meets-accessibility-checkbox]'),
    uploadDate: text('[data-test-upload-date]'),
    downloadText: text('[data-test-downloadurl] a'),
    downloadUrl: attribute('href', '[data-test-downloadurl] a'),
    link: text('[data-test-link] a'),
    citation: text('[data-test-citation]'),
    hasCopyrightPermission: isVisible('[data-test-copyrightpermission]'),
    hasCopyrightRationale: isVisible('[data-test-copyrightrationale]'),
    hasMarkedAccessibleToggle: isVisible('[data-test-meets-accessibility-checkbox]'),
    hasLink: isVisible('[data-test-link]'),
    hasCitation: isVisible('[data-test-citation]'),
    hasFile: isVisible('[data-test-downloadurl]'),
    required: clickable('[data-test-required-checkbox]'),
    publicNotes: clickable('[data-test-public-notes-checkbox]'),
    status: fillable('select', { at: 0 }),
    statusValue: value('select', { at: 0 }),
    notes: {
      scope: '[data-test-instructional-notes]',
      update: pageObjectFillInQuillEditor('[data-test-html-editor]'),
      value: pageObjectQuillEditorValue('[data-test-html-editor]'),
    },
    addStartDate: clickable('[data-test-add-start-date]'),
    addEndDate: clickable('[data-test-add-end-date]'),
    timedReleaseSummary: text('.timed-release-schedule'),
    save: clickable('[data-test-save]'),
    cancel: clickable('[data-test-cancel]'),
    meshManager,
    startDate: {
      scope: '[data-test-start-date]',
      datePicker,
    },
    startTime: {
      scope: '[data-test-start-time]',
      timePicker,
    },
    endDate: {
      scope: '[data-test-end-date]',
      datePicker,
    },
    endTime: {
      scope: '[data-test-end-time]',
      timePicker,
    },
    hasEndDateValidationError: isVisible('[data-test-end-date-validation-error-message]'),
    hasTitleValidationError: isVisible('[data-test-title-validation-error-message]'),
  },
  sortManager: {
    scope: '[data-test-detail-learning-materials-sort-manager]',
    save: clickable('[data-test-save]'),
    cancel: clickable('[data-test-cancel]'),
  },
};

export default definition;
export const component = create(definition);

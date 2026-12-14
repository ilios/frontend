import { fn, uniqueId } from '@ember/helper';
import { on } from '@ember/modifier';
import { action } from '@ember/object';
import { service } from '@ember/service';
import FaIcon from '@fortawesome/ember-fontawesome/components/fa-icon';
import { faArrowUpRightFromSquare, faCopy, faDownload } from '@fortawesome/free-solid-svg-icons';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { task } from 'ember-concurrency';
import perform from 'ember-concurrency/helpers/perform';
import formatDate from 'ember-intl/helpers/format-date';
import t from 'ember-intl/helpers/t';
import set from 'ember-set-helper/helpers/set';
import { and, eq, not } from 'ember-truth-helpers';
import { DateTime } from 'luxon';
import { date, string } from 'yup';

import YupValidations from '../classes/yup-validations';
import pick from '../helpers/pick';
import focus from '../modifiers/focus';
import { findById } from '../utils/array-helpers';
import CopyButton from './copy-button';
import DatePicker from './date-picker';
import HtmlEditor from './html-editor';
import LoadingSpinner from './loading-spinner';
import MeshManager from './mesh-manager';
import TimePicker from './time-picker';
import TimedReleaseSchedule from './timed-release-schedule';
import UserNameInfo from './user-name-info';
import YupValidationMessage from './yup-validation-message';

export default class LearningmaterialManagerComponent extends Component {
  @service store;
  @service flashMessages;
  @service intl;

  constructor() {
    super(...arguments);
    this.loadExistingData();
  }

  validations = new YupValidations(this, {
    title: string().required().min(4).max(120),
    startDate: date().notRequired(),
    endDate: date()
      .notRequired()
      .when('startDate', {
        is: (startDate) => !!startDate, // Check if the startDate field has a value
        then: (schema) =>
          schema.test(
            'is-end-date-after-start-date',
            (d) => {
              return {
                path: d.path,
                messageKey: 'errors.after',
                values: {
                  after: this.intl.t('general.startDate'),
                },
              };
            },
            (value) => {
              if (!value) {
                return true;
              }
              return (
                DateTime.fromJSDate(value).diff(DateTime.fromJSDate(this.startDate), 'minutes') > 1
              );
            },
          ),
      }),
  });

  @tracked isLoaded = false;

  @tracked notes;
  @tracked learningMaterial;
  @tracked title;
  @tracked endDate;
  @tracked type;
  @tracked owningUser;
  @tracked originalAuthor;
  @tracked description;
  @tracked copyrightPermission;
  @tracked copyrightRationale;
  @tracked markedAccessible;
  @tracked citation;
  @tracked link;
  @tracked mimetype;
  @tracked absoluteFileUri;
  @tracked filename;
  @tracked uploadDate;
  @tracked closeManager;
  @tracked terms;
  @tracked startDate;
  @tracked parentMaterial;
  @tracked statusId;
  @tracked userRoleTitle;
  @tracked publicNotes;
  @tracked required;

  get isFile() {
    return this.type === 'file';
  }
  get isLink() {
    return this.type === 'link';
  }
  get isCitation() {
    return this.type === 'citation';
  }

  defaultTime = DateTime.fromObject({
    hour: 8,
    minute: 0,
    second: 0,
  }).toJSDate();

  updateOtherDate = (originalDate, value) => {
    const otherDate = DateTime.fromJSDate(value);
    this[originalDate] = DateTime.fromObject({
      month: otherDate.month,
      day: otherDate.day,
      hour: 8,
      minute: 0,
      second: 0,
    }).toJSDate();
  };

  @action
  updateDate(which, value) {
    const { hour, minute } = DateTime.fromJSDate(this[which]);
    const { year, ordinal } = DateTime.fromJSDate(value);
    this[which] = DateTime.fromObject({
      year,
      ordinal,
      hour,
      minute,
      second: 0,
    }).toJSDate();

    if (which == 'startDate' && this['endDate']) {
      if (DateTime.fromJSDate(value) > DateTime.fromJSDate(this['endDate'])) {
        this.updateOtherDate('endDate', value);
      }
    }

    if (which == 'endDate' && this['startDate']) {
      if (DateTime.fromJSDate(value) < DateTime.fromJSDate(this['startDate'])) {
        this.updateOtherDate('startDate', value);
      }
    }
  }
  @action
  updateTime(which, value, type) {
    let { year, ordinal, hour, minute } = DateTime.fromJSDate(this[which]);

    if (type === 'hour') {
      hour = value;
    }
    if (type === 'minute') {
      minute = value;
    }

    this[which] = DateTime.fromObject({
      year: year,
      ordinal: ordinal,
      hour: hour,
      minute: minute,
      second: 0,
    }).toJSDate();

    this.validations.addErrorDisplayFor(which);
  }

  @action
  addDate(which) {
    if (which == 'endDate') {
      if (this['startDate']) {
        this.updateOtherDate('endDate', this['startDate']);
      } else {
        this[which] = this.defaultTime;
      }
    } else {
      if (which == 'startDate') {
        if (this['endDate']) {
          this.updateOtherDate('startDate', this['endDate']);
        } else {
          this[which] = this.defaultTime;
        }
      }
    }
  }
  @action
  addTerm(term) {
    this.terms = [...this.terms, term];
  }
  @action
  removeTerm(term) {
    this.terms = this.terms.filter((obj) => obj !== term);
  }
  @action
  updateStatusId(event) {
    this.statusId = event.target.value;
  }

  get courseLearningMaterialIds() {
    if (!this.parentMaterial) {
      return [];
    }
    return this.parentMaterial.hasMany('courseLearningMaterials').ids();
  }

  get sessionLearningMaterialIds() {
    if (!this.parentMaterial) {
      return [];
    }
    return this.parentMaterial.hasMany('sessionLearningMaterials').ids();
  }

  /**
   * Whether the given learning material is linked to no more than one session or course.
   */
  get isLinkedOnlyOnce() {
    return this.courseLearningMaterialIds.length + this.sessionLearningMaterialIds.length === 1;
  }

  get currentStatus() {
    return findById(this.args.learningMaterialStatuses, this.statusId);
  }

  async loadExistingData() {
    if (!this.args.learningMaterial) {
      throw new Error('LearningMaterialManagerComponent requires a learningMaterial argument');
    }
    const { learningMaterial } = this.args;
    const parentMaterial = await learningMaterial.learningMaterial;
    this.notes = learningMaterial.notes;
    this.required = learningMaterial.required;
    this.publicNotes = learningMaterial.publicNotes;
    this.startDate = learningMaterial.startDate;
    this.endDate = learningMaterial.endDate;

    this.terms = await learningMaterial.meshDescriptors;
    this.parentMaterial = parentMaterial;
    this.type = parentMaterial.type;
    this.title = parentMaterial.title;
    this.originalAuthor = parentMaterial.originalAuthor;
    this.description = parentMaterial.description;
    this.copyrightPermission = parentMaterial.copyrightPermission;
    this.copyrightRationale = parentMaterial.copyrightRationale;
    this.markedAccessible = parentMaterial.markedAccessible;
    this.citation = parentMaterial.citation;
    this.link = parentMaterial.link;
    this.mimetype = parentMaterial.mimetype;
    this.absoluteFileUri = parentMaterial.absoluteFileUri;
    this.filename = parentMaterial.filename;
    this.uploadDate = parentMaterial.uploadDate;

    const status = await parentMaterial.status;
    this.statusId = status.id;
    this.owningUser = await parentMaterial.owningUser;
    const userRole = await parentMaterial.userRole;
    this.userRoleTitle = userRole.title;

    this.isLoaded = true;
  }

  save = task({ drop: true }, async () => {
    this.validations.addErrorDisplayForAllFields();
    const isValid = await this.validations.isValid();
    if (!isValid) {
      return false;
    }
    this.validations.clearErrorDisplay();

    this.args.learningMaterial.set('publicNotes', this.publicNotes);
    this.args.learningMaterial.set('required', this.required);
    this.args.learningMaterial.set('notes', this.notes);
    this.args.learningMaterial.set('startDate', this.startDate);
    this.args.learningMaterial.set('endDate', this.endDate);

    this.parentMaterial.set('status', this.currentStatus);
    this.parentMaterial.set('title', this.title);
    this.parentMaterial.set('description', this.description);
    this.parentMaterial.set('markedAccessible', this.markedAccessible);

    this.args.learningMaterial.set('meshDescriptors', this.terms);
    await this.args.learningMaterial.save();
    await this.parentMaterial.save();
    this.args.closeManager();
  });

  textCopied = task({ restartable: true }, async () => {
    this.flashMessages.success(this.intl.t('general.copiedSuccessfully'));
  });

  getLearningMaterialLink = () => {
    return this.link;
  };
  getLearningMaterialAbsoluteFileUri = () => {
    return this.absoluteFileUri;
  };
  <template>
    <div class="learningmaterial-manager">
      {{#if this.isLoaded}}
        {{#let (uniqueId) as |templateId|}}
          <section class="ilios-overview">
            <div class="overview-content">

              {{#if this.isFile}}
                <div class="overview-block">
                  <label>
                    {{t "general.file"}}:
                  </label>
                  <span class="downloadurl" data-test-downloadurl>
                    {{#if (eq this.mimetype "application/pdf")}}
                      <a href="{{this.absoluteFileUri}}?inline">{{this.filename}}</a>
                      <a href={{this.absoluteFileUri}} target="_blank" rel="noopener noreferrer">
                        <FaIcon @icon={{faDownload}} @title={{t "general.download"}} />
                      </a>
                    {{else}}
                      <a href={{this.absoluteFileUri}} target="_blank" rel="noopener noreferrer">
                        {{this.filename}}
                      </a>
                    {{/if}}
                    <CopyButton
                      @getClipboardText={{this.getLearningMaterialAbsoluteFileUri}}
                      @success={{perform this.textCopied}}
                      title={{t "general.copyLink"}}
                    >
                      <FaIcon @icon={{faCopy}} />
                    </CopyButton>
                  </span>
                </div>
              {{/if}}
              {{#if this.isLink}}
                <div class="overview-block">
                  <label>
                    {{t "general.link"}}:
                  </label>
                  <span class="link" data-test-link>
                    <a
                      href={{this.link}}
                      target="_blank"
                      rel="noopener noreferrer"
                    >{{this.link}}</a>
                    <CopyButton
                      @getClipboardText={{this.getLearningMaterialLink}}
                      @success={{perform this.textCopied}}
                      title={{t "general.copyLink"}}
                    >
                      <FaIcon @icon={{faCopy}} />
                    </CopyButton>
                  </span>
                </div>
              {{/if}}
              {{#if this.isCitation}}
                <div class="overview-block">
                  <label>
                    {{t "general.citation"}}:
                  </label>
                  <span data-test-citation>
                    {{this.citation}}
                  </span>
                </div>
              {{/if}}

              <div class="overview-block">
                <label>
                  {{t "general.uploadDate"}}:
                </label>
                <span data-test-upload-date>
                  {{formatDate this.uploadDate day="2-digit" month="2-digit" year="numeric"}}
                </span>
              </div>

              {{#if this.copyrightPermission}}
                <div class="overview-block">
                  <label>
                    {{t "general.copyrightPermission"}}:
                  </label>
                  {{#if this.copyrightPermission}}
                    <span class="add" data-test-copyrightpermission>
                      {{t "general.yes"}}
                    </span>
                  {{else}}
                    <span class="remove" data-test-copyrightpermission>
                      {{t "general.no"}}
                    </span>
                  {{/if}}
                </div>
              {{/if}}
              {{#if this.copyrightRationale}}
                <div class="overview-block">
                  <label>
                    {{t "general.copyrightRationale"}}:
                  </label>
                  <span data-test-copyrightrationale>
                    {{this.copyrightRationale}}
                  </span>
                </div>
              {{/if}}

              <div class="overview-block">
                <label>
                  {{t "general.owner"}}:
                </label>
                <span data-test-owning-user>
                  <UserNameInfo @user={{this.owningUser}} />
                </span>
              </div>
              <div class="overview-block">
                <label>
                  {{t "general.contentAuthor"}}:
                </label>
                <span data-test-original-author>
                  {{this.originalAuthor}}
                </span>
              </div>
              <div class="overview-block">
                <label>
                  {{t "general.userRole"}}:
                </label>
                <span data-test-user-role>
                  {{this.userRoleTitle}}
                </span>
              </div>
              <div class="overview-block">
                {{#if @editable}}
                  <div class="marked-accessible-toggle">
                    <label for="meets-accessibility-requirements">
                      {{t "general.accessibilityAgreementOverview"}}:
                    </label>
                    {{#if @accessibilityRequirementsLink}}
                      <a
                        href="{{@accessibilityRequirementsLink}}"
                        target="_blank"
                        rel="noopener noreferrer"
                        title={{t "general.accessibilityRequirementsLink"}}
                        data-test-accessibility-requirements-link
                      >
                        <FaIcon @icon={{faArrowUpRightFromSquare}} />
                      </a>
                    {{/if}}
                    <input
                      type="checkbox"
                      checked={{this.markedAccessible}}
                      id="meets-accessibility-requirements"
                      {{on "click" (set this "markedAccessible" (not this.markedAccessible))}}
                      data-test-meets-accessibility-checkbox
                    />
                  </div>
                {{else if this.markedAccessible}}
                  <label>
                    {{t "general.markedAccessible"}}:
                  </label>
                  <span class="add" data-test-marked-accessible-value>
                    {{t "general.yes"}}
                  </span>
                {{else}}
                  <label>
                    {{t "general.markedAccessible"}}:
                  </label>
                  <span class="remove" data-test-marked-accessible-value>
                    {{t "general.no"}}
                  </span>
                {{/if}}
              </div>
            </div>
          </section>

          <section class="content">

            <div class="item" data-test-displayname>
              <label for="displayname-{{templateId}}">
                {{t "general.displayName"}}:
              </label>
              {{#if (and @editable this.isLinkedOnlyOnce)}}
                <input
                  id="displayname-{{templateId}}"
                  type="text"
                  value={{this.title}}
                  disabled={{this.save.isRunning}}
                  {{focus}}
                  {{this.validations.attach "title"}}
                  {{on "input" (pick "target.value" (set this "title"))}}
                />
                <YupValidationMessage
                  @description={{t "general.title"}}
                  @validationErrors={{this.validations.errors.title}}
                  data-test-title-validation-error-message
                />
              {{else}}
                <span>
                  {{this.title}}
                </span>
              {{/if}}
            </div>

            <div class="item status required">
              <div>
                <label for="status-{{templateId}}">
                  {{t "general.status"}}:
                </label>
                {{#if @editable}}
                  <select id="status-{{templateId}}" {{on "change" this.updateStatusId}}>
                    {{#each @learningMaterialStatuses as |status|}}
                      <option
                        value={{status.id}}
                        selected={{eq status.id this.statusId}}
                      >{{status.title}}</option>
                    {{/each}}
                  </select>
                {{else}}
                  {{this.currentStatus.title}}
                {{/if}}
              </div>

              <div>
                <label for="required-{{templateId}}">
                  {{t "general.required"}}:
                </label>
                {{#if @editable}}
                  <input
                    id="required-{{templateId}}"
                    type="checkbox"
                    checked={{this.required}}
                    {{on "click" (set this "required" (not this.required))}}
                    data-test-required-checkbox
                  />
                {{else if this.required}}
                  <span class="add">
                    {{t "general.yes"}}
                  </span>
                {{else}}
                  <span class="remove">
                    {{t "general.no"}}
                  </span>
                {{/if}}
              </div>
            </div>

            <div class="item">
              <label>
                {{t "general.description"}}:
              </label>
              <span class="description normalize-external-editor" data-test-description>
                {{#if (and @editable this.isLinkedOnlyOnce)}}
                  <HtmlEditor @content={{this.description}} @update={{set this "description"}} />
                {{else}}
                  {{! template-lint-disable no-triple-curlies }}
                  <span>
                    {{{this.description}}}
                  </span>
                {{/if}}
              </span>
            </div>

            <div class="item">
              <div class="normalize-external-editor" data-test-instructional-notes>
                <label>
                  {{t "general.instructionalNotes"}}:
                </label>
                {{#if @editable}}
                  <HtmlEditor @content={{this.notes}} @update={{set this "notes"}} />
                {{else}}
                  <span>
                    {{! template-lint-disable no-triple-curlies }}
                    {{{this.notes}}}
                  </span>
                {{/if}}
              </div>

              <div class="publicnotes">
                <label for="public-notes-{{templateId}}">
                  {{t "general.showNotesToStudents"}}:
                </label>
                {{#if @editable}}
                  <input
                    id="public-notes-{{templateId}}"
                    type="checkbox"
                    checked={{this.publicNotes}}
                    {{on "click" (set this "publicNotes" (not this.publicNotes))}}
                    data-test-public-notes-checkbox
                  />
                {{else if this.publicNotes}}
                  <span class="add">
                    {{t "general.yes"}}
                  </span>
                {{else}}
                  <span class="remove">
                    {{t "general.no"}}
                  </span>
                {{/if}}
              </div>
            </div>

            <div class="item timed-release">
              <label>
                {{t "general.timedRelease"}}:
              </label>
              <TimedReleaseSchedule @startDate={{this.startDate}} @endDate={{this.endDate}} />
              <div class="timed-release-dates buttons">
                <div>
                  {{#if this.startDate}}
                    <div class="item start">
                      <div data-test-start-date>
                        <label>
                          {{t "general.startDate"}}:
                        </label>
                        {{#if @editable}}
                          <DatePicker
                            @value={{this.startDate}}
                            @onChange={{fn this.updateDate "startDate"}}
                          />
                        {{else}}
                          {{formatDate this.startDate day="2-digit" month="2-digit" year="numeric"}}
                        {{/if}}
                      </div>
                      <div data-test-start-time>
                        <label>
                          {{t "general.startTime"}}:
                        </label>
                        {{#if @editable}}
                          <TimePicker
                            @date={{this.startDate}}
                            @action={{fn this.updateTime "startDate"}}
                          />
                        {{else}}
                          {{formatDate
                            this.startDate
                            day="2-digit"
                            month="2-digit"
                            year="numeric"
                            hour12=true
                            hour="2-digit"
                            minute="2-digit"
                          }}
                        {{/if}}
                      </div>
                    </div>
                    {{#if @editable}}
                      <button
                        class="remove-date cancel"
                        type="button"
                        {{on "click" (fn (set this "startDate") null)}}
                      >
                        {{t "general.timedReleaseClearStartDate"}}
                      </button>
                    {{/if}}
                  {{else if @editable}}
                    <p>
                      <button
                        class="add-date done"
                        type="button"
                        data-test-add-start-date
                        {{on "click" (fn this.addDate "startDate")}}
                      >
                        {{t "general.timedReleaseAddStartDate"}}
                      </button>
                    </p>
                  {{/if}}
                </div>
                <div>
                  {{#if this.endDate}}
                    <div class="item end">
                      <div data-test-end-date>
                        <label>
                          {{t "general.endDate"}}:
                        </label>
                        {{#if @editable}}
                          <DatePicker
                            @value={{this.endDate}}
                            @onChange={{fn this.updateDate "endDate"}}
                          />
                        {{else}}
                          {{formatDate this.endDate day="2-digit" month="2-digit" year="numeric"}}
                        {{/if}}
                      </div>
                      <div data-test-end-time>
                        <label>
                          {{t "general.endTime"}}:
                        </label>
                        {{#if @editable}}
                          <TimePicker
                            @date={{this.endDate}}
                            @action={{fn this.updateTime "endDate"}}
                          />
                        {{else}}
                          {{formatDate
                            this.endDate
                            day="2-digit"
                            month="2-digit"
                            year="numeric"
                            hour12=true
                            hour="2-digit"
                            minute="2-digit"
                          }}
                        {{/if}}
                      </div>
                      <YupValidationMessage
                        @description={{t "general.endDate"}}
                        @validationErrors={{this.validations.errors.endDate}}
                        data-test-end-date-validation-error-message
                      />
                    </div>
                    {{#if @editable}}
                      <button
                        class="remove-date cancel"
                        type="button"
                        {{on "click" (fn (set this "endDate") null)}}
                      >
                        {{t "general.timedReleaseClearEndDate"}}
                      </button>
                    {{/if}}
                  {{else if @editable}}
                    <p>
                      <button
                        class="add-date done"
                        type="button"
                        data-test-add-end-date
                        {{on "click" (fn this.addDate "endDate")}}
                      >
                        {{t "general.timedReleaseAddEndDate"}}
                      </button>
                    </p>
                  {{/if}}
                </div>
              </div>
            </div>

            {{#if @showMeSH}}
              <MeshManager
                @terms={{this.terms}}
                @editable={{@editable}}
                @add={{this.addTerm}}
                @remove={{this.removeTerm}}
                @targetItemTitle={{this.title}}
                @ignoreFocus={{true}}
              />
            {{/if}}

            <div class="buttons">
              {{#if @editable}}
                <button
                  class="done"
                  type="button"
                  disabled={{this.save.isRunning}}
                  {{on "click" (perform this.save)}}
                  data-test-save
                >
                  {{#if this.save.isRunning}}
                    <LoadingSpinner />
                  {{else}}
                    {{t "general.done"}}
                  {{/if}}
                </button>
                <button class="cancel" type="button" {{on "click" @closeManager}} data-test-cancel>
                  {{t "general.cancel"}}
                </button>
              {{else}}
                <button type="button" {{on "click" @closeManager}}>
                  {{t "general.close"}}
                </button>
              {{/if}}
            </div>
          </section>
        {{/let}}
      {{/if}}
    </div>
  </template>
}

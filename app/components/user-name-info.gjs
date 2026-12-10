import { action } from '@ember/object';
import { guidFor } from '@ember/object/internals';
import { service } from '@ember/service';
import FaIcon from '@fortawesome/ember-fontawesome/components/fa-icon';
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { TrackedAsyncData } from 'ember-async-data';
import t from 'ember-intl/helpers/t';
import { and } from 'ember-truth-helpers';

import mouseHoverToggle from '../modifiers/mouse-hover-toggle';
import IliosTooltip from './ilios-tooltip';

export default class UserNameInfoComponent extends Component {
  @service iliosConfig;
  @tracked isHoveringOverUsernameInfo = false;

  popperOptions = {
    modifiers: [
      {
        name: 'offset',
        options: {
          offset: [0, 5],
        },
      },
    ],
  };

  showCampusNameOfRecordConfig = new TrackedAsyncData(
    this.iliosConfig.itemFromConfig('showCampusNameOfRecord'),
  );

  get usernameInfoId() {
    return `user-name-info-${guidFor(this)}`;
  }

  get usernameInfoElement() {
    return document.getElementById(this.usernameInfoId);
  }

  get showCampusNameOfRecord() {
    return this.showCampusNameOfRecordConfig.isResolved
      ? this.showCampusNameOfRecordConfig.value
      : false;
  }

  @action
  toggleUsernameInfoHover(isHovering) {
    this.isHoveringOverUsernameInfo = isHovering;
  }
  <template>
    <span class="user-name-info" data-test-user-name-info ...attributes>
      <span data-test-fullname>{{@user.fullName}}</span>
      {{#if @user.pronouns}}
        <span data-test-pronouns>({{@user.pronouns}})</span>
      {{/if}}
      {{#if (and this.showCampusNameOfRecord @user.hasDifferentDisplayName)}}
        <span
          data-test-info
          id={{this.usernameInfoId}}
          {{mouseHoverToggle this.toggleUsernameInfoHover}}
        >
          <FaIcon
            @icon={{faCircleInfo}}
            aria-label={{t "general.campusNameOfRecord"}}
            class="info"
          />
          {{#if this.isHoveringOverUsernameInfo}}
            <IliosTooltip @target={{this.usernameInfoElement}} @options={{this.popperOptions}}>
              <strong>{{t "general.campusNameOfRecord"}}:</strong>
              {{@user.fullNameFromFirstMiddleLastName}}
            </IliosTooltip>
          {{/if}}
        </span>
      {{/if}}
    </span>
  </template>
}

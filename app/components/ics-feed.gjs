import { guidFor } from '@ember/object/internals';
import { service } from '@ember/service';
import FaIcon from '@fortawesome/ember-fontawesome/components/fa-icon';
import { faSquareRss } from '@fortawesome/free-solid-svg-icons';
import Component from '@glimmer/component';
import { task } from 'ember-concurrency';
import perform from 'ember-concurrency/helpers/perform';
import t from 'ember-intl/helpers/t';
import set from 'ember-set-helper/helpers/set';

import mouseHoverToggle from '../modifiers/mouse-hover-toggle';
import CopyButton from './copy-button';
import IliosTooltip from './ilios-tooltip';

export default class IcsFeedComponent extends Component {
  @service flashMessages;
  @service intl;
  get copyButtonId() {
    return `ics-feed-copy-button-${guidFor(this)}`;
  }

  get copyButtonElement() {
    return document.getElementById(this.copyButtonId);
  }

  textCopied = task({ restartable: true }, async () => {
    this.flashMessages.success(this.intl.t('general.copiedIcsFeedUrl'));
  });

  popperOptions = {
    placement: 'right',
    modifiers: [
      {
        name: 'flip',
        options: {
          fallbackPlacements: ['bottom'],
        },
      },
      {
        name: 'offset',
        options: {
          offset: [0, 11],
        },
      },
    ],
  };

  getIcsFeedUrl = () => {
    return this.args.url;
  };
  <template>
    <div class="ilios-calendar-ics-feed" data-test-ics-feed ...attributes>
      <CopyButton
        @getClipboardText={{this.getIcsFeedUrl}}
        @success={{perform this.textCopied}}
        aria-label={{t "general.copyIcsFeedUrl"}}
        class="link-button highlight"
        id={{this.copyButtonId}}
        {{mouseHoverToggle (set this "showTooltip")}}
      >
        <FaIcon @icon={{faSquareRss}} />
      </CopyButton>
      {{#if this.showTooltip}}
        <IliosTooltip
          @target={{this.copyButtonElement}}
          @options={{this.popperOptions}}
          class="ics-feed-tooltip"
        >
          {{t "general.copyIcsFeedUrl"}}
        </IliosTooltip>
      {{/if}}
    </div>
  </template>
}

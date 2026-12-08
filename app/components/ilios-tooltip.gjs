import Component from '@glimmer/component';
import { createPopper } from '@popperjs/core';
import { modifier } from 'ember-modifier';

export default class IliosTooltipComponent extends Component {
  get applicationElement() {
    return document.querySelector('.ember-application');
  }

  popperTooltip = modifier(function popperTooltip(element, [target, options]) {
    if (!target) {
      return;
    }

    // most tooltips need an extra offset
    const defaultOptions = {
      placement: 'bottom',
      modifiers: [
        {
          name: 'offset',
          options: {
            offset: [0, 7],
          },
        },
      ],
    };

    // if missing options or just modifiers, set accordingly
    if (!options) {
      options = defaultOptions;
    } else if (!options.modifiers) {
      options.modifiers = defaultOptions.modifiers;
    }

    // initialize merged modifier collection to custom stuff,
    // and then backfill any default modifiers that don't match
    const defaultModifiers = defaultOptions.modifiers;
    const customModifiers = options.modifiers;

    const mergedModifiers = customModifiers.concat(
      defaultModifiers.filter((s) => !customModifiers.find((t) => t.name == s.name)),
    );

    options.modifiers = mergedModifiers;

    // send final options object to tooltip
    const popper = createPopper(target, element, options);

    return () => {
      popper.destroy();
    };
  });
  <template>
    {{#in-element this.applicationElement insertBefore=null}}
      <div class="ilios-tooltip" {{this.popperTooltip @target @options}} ...attributes>
        <div class="content">
          <div class="arrow" data-popper-arrow></div>
          {{#if @title}}
            <div class="title">
              {{@title}}
            </div>
          {{/if}}
          <div class="body">
            {{yield}}
          </div>
        </div>
      </div>
    {{/in-element}}
  </template>
}

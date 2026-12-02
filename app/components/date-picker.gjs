import 'flatpickr/dist/flatpickr.css';
import '../styles/components/flatpickr.scss';

import { service } from '@ember/service';
import Component from '@glimmer/component';
import t from 'ember-intl/helpers/t';

import datePicker from '../modifiers/date-picker';
import focus from '../modifiers/focus';

export default class DatePickerComponent extends Component {
  @service intl;
  <template>
    <input
      aria-label={{t "general.pickADate"}}
      class="date-picker"
      data-test-date-picker
      {{datePicker
        @value
        minDate=@minDate
        maxDate=@maxDate
        allowedWeekdays=@allowedWeekdays
        locale=this.intl.primaryLocale
        onChangeHandler=@onChange
      }}
      {{focus @autofocus}}
      ...attributes
    />
  </template>
}

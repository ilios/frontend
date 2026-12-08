import { array, fn, get } from '@ember/helper';
import { on } from '@ember/modifier';
import { action } from '@ember/object';
import { LinkTo } from '@ember/routing';
import { service } from '@ember/service';
import FaIcon from '@fortawesome/ember-fontawesome/components/fa-icon';
import { faListCheck, faSquareUpRight } from '@fortawesome/free-solid-svg-icons';
import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { TrackedAsyncData } from 'ember-async-data';
import { task, timeout } from 'ember-concurrency';
import perform from 'ember-concurrency/helpers/perform';
import t from 'ember-intl/helpers/t';
import set from 'ember-set-helper/helpers/set';
import { and, gt } from 'ember-truth-helpers';

import toggle from '../../helpers/toggle';
import animateLoading from '../../modifiers/animate-loading';
import { mapBy } from '../../utils/array-helpers';
import ExpandCollapseButton from '../expand-collapse-button';
import NewSession from '../new-session';
import SessionsGrid from '../sessions-grid';
import SessionsGridHeaderRow from '../sessions-grid-header-row';
import SessionsGridLoading from '../sessions-grid-loading';

const DEBOUNCE_DELAY = 250;

export default class CourseSessionsComponent extends Component {
  @service intl;
  @service permissionChecker;
  @service dataLoader;

  @tracked filterByLocalCache = [];
  @tracked showNewSessionForm = false;

  @tracked tableHeadersLocked = true;

  @action
  setHeaderLockedStatus(isEditing) {
    this.tableHeadersLocked = !isEditing;
  }

  @cached
  get loadedCourseSessionsData() {
    return new TrackedAsyncData(this.dataLoader.loadCourseSessions(this.args.course.id));
  }

  @cached
  get sessionTypesData() {
    if (!this.school) {
      return null;
    }
    return new TrackedAsyncData(this.school.sessionTypes);
  }

  @cached
  get courseSessionsData() {
    return new TrackedAsyncData(this.args.course.sessions);
  }

  @cached
  get schoolData() {
    return new TrackedAsyncData(this.args.course.school);
  }

  get loadedCourseSessions() {
    return this.loadedCourseSessionsData.isResolved ? this.loadedCourseSessionsData.value : null;
  }

  get sessionTypes() {
    return this.sessionTypesData?.isResolved ? this.sessionTypesData.value : [];
  }

  get courseSessions() {
    return this.courseSessionsData.isResolved ? this.courseSessionsData.value : null;
  }

  get school() {
    return this.schoolData.isResolved ? this.schoolData.value : null;
  }

  get sessions() {
    if (!this.loadedCourseSessions) {
      return false;
    }

    return this.courseSessions;
  }

  get sessionsCount() {
    return this.args.course.hasMany('sessions').ids().length;
  }

  get sessionsWithOfferingsIds() {
    return mapBy(this.sessionsWithOfferings, 'id');
  }

  get showExpandAll() {
    return this.sessionsWithOfferings.length;
  }

  get sessionsWithOfferings() {
    if (!this.sessions) {
      return [];
    }

    return this.sessions.filter((session) => {
      const ids = session.hasMany('offerings').ids();
      return ids.length > 0;
    });
  }

  get allSessionsExpanded() {
    return (
      this.sessionsWithOfferings.length &&
      this.args.expandedSessionIds?.length === this.sessionsWithOfferings.length
    );
  }

  get filterByDebounced() {
    if (this.changeFilterBy.isIdle) {
      return this.args.filterBy;
    }

    return this.filterByLocalCache;
  }

  saveSession = task(async (session) => {
    session.set('course', this.args.course);

    return await session.save();
  });

  expandSession = task(async (session) => {
    await timeout(1);
    this.args.setExpandedSessionIds([...this.args.expandedSessionIds, Number(session.id)]);
  });

  closeSession = task(async (session) => {
    await timeout(1);
    this.args.setExpandedSessionIds(this.args.expandedSessionIds.filter((id) => id !== session.id));
  });

  changeFilterBy = task({ restartable: true }, async (event) => {
    const value = event.target.value;
    this.filterByLocalCache = value;
    await timeout(DEBOUNCE_DELAY);
    this.args.setFilterBy(value);
  });

  @action
  toggleExpandAll() {
    if (this.args.expandedSessionIds?.length === this.sessionsWithOfferings.length) {
      this.args.setExpandedSessionIds(null);
    } else {
      this.args.setExpandedSessionIds(this.sessionsWithOfferingsIds);
    }
  }
  <template>
    <section
      class="course-sessions main-section"
      {{animateLoading "course-sessions" loadingTime=500}}
      data-test-course-sessions
    >
      <div class="course-sessions-header" data-test-course-sessions-header>
        <div class="title" data-test-title>
          {{t "general.sessions"}}
          ({{this.sessionsCount}})
        </div>

        <div class="actions" data-test-actions>
          {{#if this.sessionsCount}}
            <div class="filter">
              <input
                aria-label={{t "general.sessionTitleFilterPlaceholder"}}
                value={{this.filterByDebounced}}
                placeholder={{t "general.sessionTitleFilterPlaceholder"}}
                data-test-session-filter
                {{on "input" (fn (perform this.changeFilterBy))}}
              />
            </div>
          {{/if}}
          {{#if @canCreateSession}}
            <ExpandCollapseButton
              @value={{this.showNewSessionForm}}
              @action={{toggle "showNewSessionForm" this}}
              @expandButtonLabel={{t "general.newSession"}}
              @collapseButtonLabel={{t "general.close"}}
            />
          {{/if}}
          {{#if (and @canUpdateCourse (gt this.sessionsCount 0))}}
            <LinkTo
              @route="course.publishall"
              @model={{@course}}
              class="button-link"
              title={{t "general.publicationReview"}}
              data-test-publish-all
            >
              <FaIcon @icon={{faListCheck}} @fixedWidth={{true}} />
              <span class="hide-from-phone-screen">
                {{t "general.publicationReview"}}
              </span>
            </LinkTo>
          {{/if}}
        </div>
      </div>
      {{#if this.showNewSessionForm}}
        <div class="new-session-form">
          <NewSession
            @sessionTypes={{this.sessionTypes}}
            @save={{perform this.saveSession}}
            @cancel={{set this "showNewSessionForm" false}}
          />
        </div>
      {{/if}}
      {{#if this.saveSession.lastSuccessful.value}}
        <div class="save-result" data-test-new-saved-session>
          <LinkTo
            @route="session.index"
            @models={{array @course this.saveSession.lastSuccessful.value}}
          >
            <FaIcon @icon={{faSquareUpRight}} />
            <span>{{get this.saveSession.lastSuccessful.value "title"}}</span>
          </LinkTo>
          {{t "general.savedSuccessfully"}}
        </div>
      {{/if}}

      {{#if this.sessionsCount}}
        <section>
          <SessionsGridHeaderRow
            @showExpandAll={{this.showExpandAll}}
            @setSortBy={{@setSortBy}}
            @sortBy={{@sortBy}}
            @allSessionsExpanded={{this.allSessionsExpanded}}
            @toggleExpandAll={{this.toggleExpandAll}}
            @headerIsLocked={{this.tableHeadersLocked}}
          />
          {{#if this.sessions}}
            <SessionsGrid
              @sessions={{this.sessions}}
              @sortBy={{@sortBy}}
              @filterBy={{@filterBy}}
              @expandedSessionIds={{@expandedSessionIds}}
              @closeSession={{perform this.closeSession}}
              @expandSession={{perform this.expandSession}}
              @headerIsLocked={{this.tableHeadersLocked}}
              @setHeaderLockedStatus={{this.setHeaderLockedStatus}}
            />
          {{else}}
            <SessionsGridLoading @count={{this.sessionsCount}} />
          {{/if}}
        </section>
      {{/if}}
    </section>
  </template>
}

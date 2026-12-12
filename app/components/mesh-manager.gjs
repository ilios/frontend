import { array, fn, uniqueId } from '@ember/helper';
import { on } from '@ember/modifier';
import { action } from '@ember/object';
import { service } from '@ember/service';
import FaIcon from '@fortawesome/ember-fontawesome/components/fa-icon';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { task, timeout } from 'ember-concurrency';
import perform from 'ember-concurrency/helpers/perform';
import t from 'ember-intl/helpers/t';
import onKey from 'ember-keyboard/modifiers/on-key';
import { and, lte } from 'ember-truth-helpers';

import includes from '../helpers/includes';
import join from '../helpers/join';
import mapBy0 from '../helpers/map-by';
import focus from '../modifiers/focus';
import { mapBy, sortBy } from '../utils/array-helpers';
import LoadingSpinner from './loading-spinner';
import MeshDescriptorLastTreeNumber from './mesh-descriptor-last-tree-number';

const DEBOUNCE_TIMEOUT = 250;
const MIN_INPUT = 3;
const SEARCH_RESULTS_PER_PAGE = 50;

export default class MeshManagerComponent extends Component {
  @service store;
  @service intl;
  @tracked query = '';
  @tracked searchResults = [];
  @tracked searchPage = 0;
  @tracked hasMoreSearchResults = false;

  get terms() {
    return this.args.terms ?? [];
  }

  get hasSearchQuery() {
    return this.query.trim() !== '';
  }

  get sortedTerms() {
    if (!this.terms || this.terms.length === 0) {
      return [];
    }
    return sortBy(this.args.terms, 'name');
  }

  @action
  clear() {
    this.searchResults = [];
    this.searchPage = 0;
    this.hasMoreSearchResults = false;
    this.query = '';
  }

  @action
  add(term) {
    if (!this.args.editable) {
      return;
    }

    if (mapBy(this.terms, 'id').includes(term.id)) {
      return;
    }
    this.args.add(term);
  }

  @action
  update(event) {
    this.query = event.target.value;
    this.search.perform();
  }

  search = task({ restartable: true }, async () => {
    if (this.query.length < MIN_INPUT) {
      this.searchResults = [];
      return; // don't linger around return right away
    }
    await timeout(DEBOUNCE_TIMEOUT);
    const descriptors = (
      await this.store.query('mesh-descriptor', {
        q: this.query,
        limit: SEARCH_RESULTS_PER_PAGE + 1,
      })
    ).slice();

    this.searchPage = 1;
    this.hasMoreSearchResults = descriptors.length > SEARCH_RESULTS_PER_PAGE;
    if (this.hasMoreSearchResults) {
      descriptors.pop();
    }
    this.searchResults = descriptors;
  });

  searchMore = task({ drop: true }, async () => {
    const descriptors = (
      await this.store.query('mesh-descriptor', {
        q: this.query,
        limit: SEARCH_RESULTS_PER_PAGE + 1,
        offset: this.searchPage * SEARCH_RESULTS_PER_PAGE,
      })
    ).slice();
    this.searchPage = this.searchPage + 1;
    this.hasMoreSearchResults = descriptors.length > SEARCH_RESULTS_PER_PAGE;
    if (this.hasMoreSearchResults) {
      descriptors.pop();
    }
    this.searchResults = [...this.searchResults, ...descriptors];
  });
  <template>
    <section class="mesh-manager" data-test-mesh-manager>
      {{#let (uniqueId) as |templateId|}}
        {{#if @targetItemTitle}}
          <h2 class="target-title">
            {{t "general.selectedMeshFor" title=@targetItemTitle}}
          </h2>
        {{/if}}
        {{#if this.sortedTerms.length}}
          <ul class="selected-terms">
            {{#each this.sortedTerms as |term|}}
              <li>
                {{#if @editable}}
                  <button type="button" {{on "click" (fn @remove term)}}>
                    <span class="term-title">
                      {{term.name}}
                    </span>
                    <span class="term-details">
                      {{term.id}}
                      {{#if term.deleted}}
                        -
                        <span class="deprecated">({{t "general.deprecatedAbbreviation"}})</span>
                      {{else if term.trees.length}}
                        -
                        <MeshDescriptorLastTreeNumber @descriptor={{term}} />
                      {{/if}}
                    </span>
                    <FaIcon @icon={{faXmark}} class="remove" />
                  </button>
                {{else}}
                  <span class="term-title">
                    {{term.name}}
                  </span>
                  <span class="term-details">
                    {{term.id}}
                    {{#if term.deleted}}
                      -
                      <span class="deprecated">({{t "general.deprecatedAbbreviation"}})</span>
                    {{else if term.trees.length}}
                      -
                      <MeshDescriptorLastTreeNumber @descriptor={{term}} />
                    {{/if}}
                  </span>
                {{/if}}
              </li>
            {{/each}}
          </ul>
        {{else}}
          <div class="no-results">{{t "general.none"}}</div>
        {{/if}}
        {{#if @editable}}
          <div class="mesh-search" data-test-mesh-search>
            <label for="mesh-search-{{templateId}}">{{t "general.searchMesh"}}:</label>
            {{#if @ignoreFocus}}
              <input
                id="mesh-search-{{templateId}}"
                autocomplete="off"
                class="search-input"
                type="search"
                value={{this.query}}
                placeholder={{t "general.search"}}
                {{on "input" this.update}}
                {{onKey "Escape" this.clear event="keyup"}}
              />
            {{else}}
              <input
                id="mesh-search-{{templateId}}"
                {{focus}}
                autocomplete="off"
                class="search-input"
                type="search"
                value={{this.query}}
                placeholder={{t "general.search"}}
                {{on "input" this.update}}
                {{onKey "Escape" this.clear event="keyup"}}
              />
            {{/if}}
          </div>
        {{/if}}
        <div data-test-search-results-container>
          {{#if this.search.isRunning}}
            <ul class="mesh-search-results">
              <li>
                {{t "general.currentlySearchingPrompt"}}
              </li>
            </ul>
          {{else if (and this.hasSearchQuery (lte this.query.length 2))}}
            <ul class="mesh-search-results" data-test-search-results>
              <li data-test-search-result>
                {{t "general.moreInputRequiredPrompt"}}
              </li>
            </ul>
          {{else if this.searchResults.length}}
            <ul class="mesh-search-results" data-test-search-results>
              {{#each this.searchResults as |term|}}
                <li
                  class={{if (includes term.id (mapBy0 "id" this.terms)) "disabled"}}
                  data-test-search-result
                >
                  <button type="button" {{on "click" (fn this.add term)}}>
                    <span class="descriptor-name" data-test-name>
                      {{term.name}}
                    </span>
                    <span class="descriptor-id">
                      {{term.id}}
                      {{#if term.trees.length}}
                        -
                        <MeshDescriptorLastTreeNumber @descriptor={{term}} />
                      {{/if}}
                    </span>
                    <ul class="mesh-concepts">
                      {{#each term.concepts as |concept|}}
                        {{#if concept.scopeNote}}
                          <li
                            class={{join
                              " "
                              (array
                                (if (includes term.id (mapBy0 "id" this.terms)) "disabled")
                                (if concept.hasTruncatedScopeNote "truncated")
                              )
                            }}
                          >
                            {{concept.truncatedScopeNote}}
                          </li>
                        {{/if}}
                      {{/each}}
                    </ul>
                  </button>
                </li>
              {{/each}}
            </ul>
            {{#if this.hasMoreSearchResults}}
              <button
                disabled={{if this.searchMore.isRunning true}}
                type="button"
                {{on "click" (perform this.searchMore)}}
                data-test-show-more
              >
                {{#if this.searchMore.isRunning}}
                  <LoadingSpinner />
                {{/if}}
                {{t "general.showMore"}}
              </button>
            {{/if}}
          {{else if (and this.hasSearchQuery this.search.lastSuccessful)}}
            <ul class="mesh-search-results" data-test-search-results>
              <li data-test-search-result>
                {{t "general.noSearchResultsPrompt"}}
              </li>
            </ul>
          {{/if}}
        </div>
      {{/let}}
    </section>
  </template>
}

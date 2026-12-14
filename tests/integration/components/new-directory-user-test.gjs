import Service from '@ember/service';
import { render } from '@ember/test-helpers';
import a11yAudit from 'ember-a11y-testing/test-support/audit';
import NewDirectoryUser from 'frontend/components/new-directory-user';
import noop from 'frontend/helpers/noop';
import { setupRenderingTest, takeComponentScreenshot } from 'frontend/tests/helpers';
import { setupMSW } from 'frontend/tests/msw';
import { component } from 'frontend/tests/pages/components/new-directory-user';
import { module, test } from 'qunit';

module('Integration | Component | new-directory-user', function (hooks) {
  setupRenderingTest(hooks);
  setupMSW(hooks);

  hooks.beforeEach(async function () {
    const schools = await this.server.createList('school', 3);
    const user = await this.server.create('user', {
      school: schools[0],
    });
    const userModel = await this.owner.lookup('service:store').findRecord('user', user.id);
    class PermissionCheckerMock extends Service {
      async canCreateUser() {
        return true;
      }
    }
    class CurrentUserMock extends Service {
      async getModel() {
        return userModel;
      }
    }

    this.owner.register('service:current-user', CurrentUserMock);
    this['current-user'] = this.owner.lookup('service:current-user');
    this.owner.register('service:permissionChecker', PermissionCheckerMock);
    await this.owner.lookup('service:store').findAll('school');
  });

  test('it renders and is accessible', async function (assert) {
    await render(
      <template><NewDirectoryUser @close={{(noop)}} @setSearchTerms={{(noop)}} /></template>,
    );
    await a11yAudit(this.element);
    await takeComponentScreenshot(assert);
    assert.ok(true, 'no a11y errors found.');
  });

  test('input into the search field fires action', async function (assert) {
    const searchTerm = 'search for me!';
    this.set('setSearchTerms', (val) => {
      assert.step('setSearchTerms called');
      assert.strictEqual(val, searchTerm, 'changes to search get sent as action');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{this.setSearchTerms}}
          @searchTerms={{this.startingSearchTerms}}
        />
      </template>,
    );
    await component.search.set(searchTerm);
    await component.search.submit();
    assert.verifySteps(['setSearchTerms called']);
  });

  test('initial search input fires search and fills input', async function (assert) {
    const startingSearchTerms = 'start here';
    this.server.get(`/application/directory/search`, ({ request }) => {
      const { searchParams } = new URL(request.url);
      assert.strictEqual(Number(searchParams.get('limit')), 51);
      assert.strictEqual(searchParams.get('searchTerms'), startingSearchTerms);
      assert.step('API called');
      return {
        results: [],
      };
    });
    this.set('startingSearchTerms', startingSearchTerms);
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @searchTerms={{this.startingSearchTerms}}
        />
      </template>,
    );
    assert.strictEqual(component.search.value, startingSearchTerms);
    assert.verifySteps(['API called']);
  });

  test('pressing escape in search box clears search term', async function (assert) {
    const startingSearchTerms = 'start here';
    this.server.get(`/application/directory/search`, () => {
      assert.step('API called');
      return {
        results: [],
      };
    });
    this.set('startingSearchTerms', startingSearchTerms);
    this.set('setSearchTerms', (what) => {
      assert.step('setSearchTerms called');
      assert.strictEqual(what, '');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{this.setSearchTerms}}
          @searchTerms={{this.startingSearchTerms}}
        />
      </template>,
    );
    assert.strictEqual(component.search.value, startingSearchTerms);
    await component.search.clearOnEscape();
    assert.verifySteps(['API called', 'setSearchTerms called']);
  });

  test('create new user', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    const user1 = await this.server.create('user', {
      firstName: 'user1-first',
      lastName: 'user1-last',
      displayName: 'user1-display',
      campusId: 'user1-campus',
      email: 'user1@test.com',
      phone: 'user11234',
    });
    const user2 = await this.server.create('user', {
      firstName: 'user2-first',
      lastName: 'user2-last',
      displayName: '',
      campusId: 'user2-campus',
      email: 'user2@test.com',
      phone: 'user21234',
    });
    const auth2 = await this.server.create('authentication', {
      user: user2,
      username: 'user2-username',
    });
    const user3 = await this.server.create('user', {
      firstName: 'user3-first',
      lastName: 'user3-last',
      displayName: '',
      campusId: null,
      email: null,
      phone: 'user31234',
    });
    const searchResult1 = {
      firstName: user1.firstName,
      lastName: user1.lastName,
      displayName: user1.displayName,
      campusId: user1.campusId,
      email: user1.email,
      telephoneNumber: user1.phone,
      username: 'user1-username',
      user: null,
    };
    const searchResult2 = {
      firstName: user2.firstName,
      lastName: user2.lastName,
      displayName: user2.displayName,
      campusId: user2.campusId,
      email: user2.email,
      telephoneNumber: user2.phone,
      username: auth2.username,
      user: 4136,
    };
    const searchResult3 = {
      firstName: user3.firstName,
      lastName: user3.lastName,
      displayName: user3.displayName,
      campusId: user3.campusId,
      email: user3.email,
      telephoneNumber: user3.phone,
      username: null,
      user: null,
    };
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', ({ request }) => {
      const { searchParams } = new URL(request.url);
      assert.strictEqual(Number(searchParams.get('limit')), 51);
      assert.strictEqual(searchParams.get('searchTerms'), 'searchterm');
      assert.step('application/directory/search API called');
      return {
        results: [searchResult1, searchResult2, searchResult3],
      };
    });
    this.set('transitionToUser', (userId) => {
      assert.step('transitionToUser called');
      assert.strictEqual(Number(userId), 5, 'after saving we transition to the right user');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{this.transitionToUser}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    await takeComponentScreenshot(assert, 'search');
    assert.strictEqual(component.searchResults.length, 3);
    assert.ok(component.searchResults[0].userCanBeAdded);
    assert.strictEqual(component.searchResults[0].name, `${searchResult1.displayName}`);
    assert.strictEqual(component.searchResults[0].campusId, searchResult1.campusId);
    assert.strictEqual(component.searchResults[0].email, searchResult1.email);
    assert.ok(component.searchResults[1].userAlreadyExists);
    assert.strictEqual(
      component.searchResults[1].name,
      `${searchResult2.firstName} ${searchResult2.lastName}`,
    );
    assert.strictEqual(component.searchResults[1].campusId, searchResult2.campusId);
    assert.strictEqual(component.searchResults[1].email, searchResult2.email);
    assert.ok(component.searchResults[2].userCannotBeAdded);
    assert.strictEqual(
      component.searchResults[2].name,
      `${searchResult3.firstName} ${searchResult3.lastName}`,
    );
    assert.strictEqual(component.searchResults[2].campusId, '');
    assert.strictEqual(component.searchResults[2].email, '');

    await component.searchResults[0].addUser();

    assert.strictEqual(component.form.firstName, `First Name: ${searchResult1.firstName}`);
    assert.strictEqual(component.form.lastName, `Last Name: ${searchResult1.lastName}`);
    assert.strictEqual(component.form.displayName, `Display Name: ${searchResult1.displayName}`);
    assert.strictEqual(component.form.campusId, `Campus ID: ${searchResult1.campusId}`);
    assert.strictEqual(component.form.email, `Email: ${searchResult1.email}`);
    assert.strictEqual(component.form.phone, `Phone: ${searchResult1.telephoneNumber}`);
    assert.strictEqual(component.form.otherId.label, 'Other ID:');
    assert.strictEqual(component.form.otherId.value, '');
    assert.strictEqual(component.form.username.text, `Username: ${searchResult1.username}`);
    assert.strictEqual(component.form.school.value, '1');

    await takeComponentScreenshot(assert, 'add user');
    await component.form.submit();

    const userModel = await this.owner.lookup('service:store').findRecord('user', 5);
    const authenticationModel = await userModel.get('authentication');
    assert.strictEqual(userModel.firstName, searchResult1.firstName);
    assert.strictEqual(userModel.middleName, null);
    assert.strictEqual(userModel.lastName, searchResult1.lastName);
    assert.strictEqual(userModel.displayName, searchResult1.displayName);
    assert.strictEqual(userModel.campusId, searchResult1.campusId);
    assert.strictEqual(userModel.otherId, null);
    assert.strictEqual(userModel.phone, searchResult1.telephoneNumber);
    assert.strictEqual(userModel.email, searchResult1.email);
    assert.strictEqual(Number((await userModel.school).id), 1);
    assert.strictEqual(Number(userModel.id), 5);
    assert.strictEqual(authenticationModel.username, searchResult1.username);
    assert.strictEqual(authenticationModel.password, null);
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
      'transitionToUser called',
    ]);
  });

  test('create new user in another school #4830', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    const searchResult = {
      firstName: 'first',
      lastName: 'last',
      displayName: '',
      campusId: '123',
      email: 'user1@example.edu',
      telephoneNumber: '805',
      username: 'test',
      user: null,
    };
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [searchResult],
      };
    });
    this.set('transitionToUser', (userId) => {
      assert.step('transitionToUser called');
      assert.strictEqual(Number(userId), 2, 'after saving we transition to the right user');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{this.transitionToUser}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    await component.searchResults[0].addUser();
    assert.strictEqual(component.form.school.value, '1');
    await component.form.school.select('2');
    await takeComponentScreenshot(assert);
    await component.form.submit();

    const userModel = await this.owner.lookup('service:store').findRecord('user', 2);
    const schoolModel = await userModel.school;
    assert.strictEqual(Number(userModel.id), 2);
    assert.strictEqual(Number(schoolModel.id), 2);
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
      'transitionToUser called',
    ]);
  });

  test('create new user in another school with permission in only one school #4830', async function (assert) {
    class PermissionCheckerMock extends Service {
      async canCreateUser(school) {
        return Number(school.id) === 2;
      }
    }
    this.owner.register('service:permissionChecker', PermissionCheckerMock);
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    const searchResult = {
      firstName: 'first',
      lastName: 'last',
      displayName: '',
      campusId: '123',
      email: 'user1@example.edu',
      telephoneNumber: '805',
      username: 'test',
      user: null,
    };
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [searchResult],
      };
    });
    this.set('transitionToUser', (userId) => {
      assert.step('transitionToUser called');
      assert.strictEqual(Number(userId), 2, 'after saving we transition to the right user');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{this.transitionToUser}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    await component.searchResults[0].addUser();
    assert.strictEqual(component.form.school.value, '2');
    await takeComponentScreenshot(assert);
    await component.form.submit();

    const userModel = await this.owner.lookup('service:store').findRecord('user', 2);
    const schoolModel = await userModel.school;
    assert.strictEqual(Number(userModel.id), 2);
    assert.strictEqual(Number(schoolModel.id), 2);
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
      'transitionToUser called',
    ]);
  });

  test('save with custom otherId', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [
          {
            firstName: 'first',
            lastName: 'last',
            displayName: '',
            campusId: '123',
            email: 'user1@example.edu',
            telephoneNumber: '805',
            username: null,
            user: null,
          },
        ],
      };
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{(noop)}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    await component.searchResults[0].addUser();

    assert.strictEqual(component.form.otherId.value, '');
    await component.form.otherId.set('new-other-id');
    await component.form.submit();

    const userModel = await this.owner.lookup('service:store').findRecord('user', 2);
    assert.strictEqual(Number(userModel.id), 2);
    assert.strictEqual(userModel.otherId, 'new-other-id');
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
    ]);
  });

  test('save with custom username and password', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'form',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [
          {
            firstName: 'first',
            lastName: 'last',
            displayName: '',
            campusId: '123',
            email: 'user1@example.edu',
            telephoneNumber: '805',
            username: null,
            user: null,
          },
        ],
      };
    });
    this.set('setSearchTerms', (what) => {
      assert.step('setSearchTerms called');
      assert.strictEqual(what, '');
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{this.setSearchTerms}}
          @transitionToUser={{(noop)}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    await component.searchResults[0].addUser();

    assert.strictEqual(component.form.username.value, '');
    assert.strictEqual(component.form.password.value, '');

    await component.form.username.set('new-username');
    await component.form.password.set('new-password');

    await component.form.submit();

    const userModel = await this.owner.lookup('service:store').findRecord('user', 2);
    const authenticationModel = await userModel.authentication;
    assert.strictEqual(Number(userModel.id), 2);
    assert.strictEqual(authenticationModel.username, 'new-username');
    assert.strictEqual(authenticationModel.password, 'new-password');
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
      'setSearchTerms called',
    ]);
  });

  test('validation works', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    this.server.get('/application/config', () => {
      return {
        config: {
          locale: 'en',
          type: 'form',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      return {
        results: [
          {
            firstName: 'first',
            lastName: 'last',
            displayName: '',
            campusId: '123',
            email: 'user1@example.edu',
            telephoneNumber: '805',
            username: null,
            user: null,
          },
        ],
      };
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{(noop)}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    await component.searchResults[0].addUser();

    assert.notOk(component.form.otherId.hasError);
    assert.notOk(component.form.username.hasError);
    assert.notOk(component.form.password.hasError);

    assert.strictEqual(component.form.otherId.value, '');
    assert.strictEqual(component.form.username.value, '');
    assert.strictEqual(component.form.password.value, '');

    await component.form.otherId.set('long'.repeat(5));

    await component.form.submit();
    assert.strictEqual(
      component.form.otherId.error,
      'Other ID is too long (maximum is 16 characters)',
    );
    assert.strictEqual(component.form.username.error, 'Username can not be blank');
    assert.strictEqual(component.form.password.error, 'Password can not be blank');
  });

  test('official email variations', async function (assert) {
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [
          {
            firstName: 'fname1',
            lastName: 'lname1',
            displayName: '',
            campusId: '1',
            email: 'first@example.edu',
            officialEmail: 'official-first@example.edu',
          },
          {
            firstName: 'fname2',
            lastName: 'lname2',
            displayName: '',
            campusId: '2',
            email: 'second@example.edu',
            officialEmail: 'second@example.edu',
          },
          {
            firstName: 'fname3',
            lastName: 'lname3',
            displayName: '',
            campusId: '3',
            email: 'third@example.edu',
            officialEmail: '',
          },
          {
            firstName: 'fname4',
            lastName: 'lname4',
            displayName: '',
            campusId: '4',
            email: 'fourth@example.edu',
          },
        ],
      };
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{noop}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    await takeComponentScreenshot(assert);
    assert.strictEqual(component.searchResults.length, 4);
    assert.strictEqual(component.searchResults[0].name, 'fname1 lname1');
    assert.strictEqual(
      component.searchResults[0].email,
      'first@example.edu official-first@example.edu',
    );
    assert.strictEqual(component.searchResults[1].name, 'fname2 lname2');
    assert.strictEqual(component.searchResults[1].email, 'second@example.edu');
    assert.strictEqual(component.searchResults[2].name, 'fname3 lname3');
    assert.strictEqual(component.searchResults[2].email, 'third@example.edu');
    assert.strictEqual(component.searchResults[3].name, 'fname4 lname4');
    assert.strictEqual(component.searchResults[3].email, 'fourth@example.edu');
    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
    ]);
  });

  test('directory search works if displayName is NULL #7641', async function (assert) {
    await this.server.create('user-role', {
      id: 4,
      title: 'Student',
    });
    const searchResult = {
      firstName: 'first',
      lastName: 'last',
      displayName: null,
      campusId: '123',
      email: 'user1@example.edu',
      telephoneNumber: '805',
      username: 'test',
      user: null,
    };
    this.server.get('/application/config', () => {
      assert.step('application/config API called');
      return {
        config: {
          locale: 'en',
          type: 'ldap',
          userSearchType: 'ldap',
        },
      };
    });
    this.server.get('/application/directory/search', () => {
      assert.step('application/directory/search API called');
      return {
        results: [searchResult],
      };
    });
    await render(
      <template>
        <NewDirectoryUser
          @close={{(noop)}}
          @setSearchTerms={{(noop)}}
          @transitionToUser={{(noop)}}
          @searchTerms="searchterm"
        />
      </template>,
    );

    assert.strictEqual(component.searchResults.length, 1);
    assert.ok(component.searchResults[0].userCanBeAdded);
    assert.strictEqual(component.searchResults[0].name, 'first last');

    assert.verifySteps([
      'application/config API called',
      'application/directory/search API called',
    ]);
  });
});

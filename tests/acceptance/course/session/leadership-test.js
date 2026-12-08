import { currentURL } from '@ember/test-helpers';
import { setupApplicationTest, setupAuthentication, takeScreenshot } from 'frontend/tests/helpers';
import page from 'frontend/tests/pages/session';
import { module, test } from 'qunit';

module('Acceptance | Session - Leadership', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(async function () {
    this.school = await this.server.create('school');
    this.user = await setupAuthentication({
      school: this.school,
      administeredSchools: [this.school],
    });
    await this.server.create('academic-year', { id: 2013 });

    const users = await this.server.createList('user', 5);
    this.course = await this.server.create('course', {
      year: 2013,
      school: this.school,
      directors: [users[0], users[1]],
      administrators: [users[2], users[3]],
    });
    const sessionType = await this.server.create('session-type', { school: this.school });
    this.session = await this.server.create('session', {
      course: this.course,
      administrators: [users[2], users[3]],
      studentAdvisors: [users[4]],
      sessionType,
    });
  });

  test('expanded leadership when no leaders', async function (assert) {
    const course = await this.server.create('course', {
      year: 2013,
      school: this.school,
    });
    const sessionType = await this.server.create('session-type', { school: this.school });
    const session = await this.server.create('session', {
      course,
      sessionType,
    });
    await page.visit({ courseId: course.id, sessionId: session.id });
    await takeScreenshot(assert);

    assert.strictEqual(page.details.leadershipExpanded.title, 'Leadership (0)');
    assert.ok(page.details.leadershipExpanded.manage);
  });

  test('collapsed leadership', async function (assert) {
    await page.visit({ courseId: 1, sessionId: 1 });
    await takeScreenshot(assert);

    assert.strictEqual(page.details.leadershipCollapsed.title, 'Leadership (3)');
    assert.strictEqual(page.details.leadershipCollapsed.headers.length, 1);
    assert.strictEqual(page.details.leadershipCollapsed.headers[0].title, 'Summary');

    assert.strictEqual(page.details.leadershipCollapsed.summary.length, 2);
    assert.strictEqual(page.details.leadershipCollapsed.summary[0].name, 'Administrators');
    assert.strictEqual(
      page.details.leadershipCollapsed.summary[0].value,
      'There are 2 administrators',
    );
    assert.strictEqual(page.details.leadershipCollapsed.summary[1].name, 'Student Advisors');
    assert.strictEqual(
      page.details.leadershipCollapsed.summary[1].value,
      'There is 1 student advisor',
    );
  });

  test('list leadership', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });

    assert.strictEqual(page.details.leadershipExpanded.title, 'Leadership (3)');
    const { administrators, studentAdvisors } = page.details.leadershipExpanded.leadershipList;

    assert.strictEqual(administrators.length, 2);
    assert.strictEqual(administrators[0].text, '3 guy M. Mc3son');
    assert.strictEqual(administrators[1].text, '4 guy M. Mc4son');
    assert.strictEqual(studentAdvisors.length, 1);
    assert.strictEqual(studentAdvisors[0].text, '5 guy M. Mc5son');
  });

  test('toggle between collapsed and expanded view modes', async function (assert) {
    await page.visit({ courseId: this.course.id, sessionId: this.session.id });

    assert.notOk(currentURL().includes('sessionLeadershipDetails=true'));
    assert.ok(page.details.leadershipCollapsed.isVisible);
    assert.notOk(page.details.leadershipExpanded.isVisible);

    await page.details.leadershipCollapsed.expand();

    assert.ok(currentURL().includes('sessionLeadershipDetails=true'));
    assert.notOk(page.details.leadershipCollapsed.isVisible);
    assert.ok(page.details.leadershipExpanded.isVisible);

    await page.details.leadershipExpanded.collapse();

    assert.notOk(currentURL().includes('sessionLeadershipDetails=true'));
    assert.ok(page.details.leadershipCollapsed.isVisible);
    assert.notOk(page.details.leadershipExpanded.isVisible);
  });

  test('search administrators', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });
    await page.details.leadershipExpanded.manage();
    const manager = page.details.leadershipExpanded.leadershipManager;
    await manager.administratorSearch.search('guy');
    assert.strictEqual(manager.administratorSearch.results.length, 6);
    assert.strictEqual(
      manager.administratorSearch.results[0].text,
      '0 guy M. Mc0son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[0].isSelectable);
    assert.strictEqual(
      manager.administratorSearch.results[1].text,
      '1 guy M. Mc1son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[1].isSelectable);
    assert.strictEqual(
      manager.administratorSearch.results[2].text,
      '2 guy M. Mc2son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[2].isSelectable);
    assert.strictEqual(
      manager.administratorSearch.results[3].text,
      '3 guy M. Mc3son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[3].isSelected);
    assert.strictEqual(
      manager.administratorSearch.results[4].text,
      '4 guy M. Mc4son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[4].isSelected);
    assert.strictEqual(
      manager.administratorSearch.results[5].text,
      '5 guy M. Mc5son user@example.edu',
    );
    assert.ok(manager.administratorSearch.results[5].isSelectable);
  });

  test('search student advisors', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });
    await page.details.leadershipExpanded.manage();
    const manager = page.details.leadershipExpanded.leadershipManager;
    await manager.studentAdvisorSearch.search('guy');
    assert.strictEqual(manager.studentAdvisorSearch.results.length, 6);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[0].text,
      '0 guy M. Mc0son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[0].isSelectable);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[1].text,
      '1 guy M. Mc1son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[1].isSelectable);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[2].text,
      '2 guy M. Mc2son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[2].isSelectable);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[3].text,
      '3 guy M. Mc3son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[3].isSelectable);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[4].text,
      '4 guy M. Mc4son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[4].isSelectable);
    assert.strictEqual(
      manager.studentAdvisorSearch.results[5].text,
      '5 guy M. Mc5son user@example.edu',
    );
    assert.ok(manager.studentAdvisorSearch.results[5].isSelected);
  });

  test('toggle between view and edit modes', async function (assert) {
    await page.visit({
      courseId: this.course.id,
      sessionId: this.session.id,
      sessionLeadershipDetails: true,
    });

    assert.notOk(currentURL().includes('sessionManageLeadership=true'));
    assert.ok(page.details.leadershipExpanded.leadershipList.isVisible);
    assert.notOk(page.details.leadershipExpanded.leadershipManager.isVisible);

    await page.details.leadershipExpanded.manage();

    assert.ok(currentURL().includes('sessionManageLeadership=true'));
    assert.notOk(page.details.leadershipExpanded.leadershipList.isVisible);
    assert.ok(page.details.leadershipExpanded.leadershipManager.isVisible);

    await page.details.leadershipExpanded.cancel();

    assert.notOk(currentURL().includes('sessionManageLeadership=true'));
    assert.ok(page.details.leadershipExpanded.leadershipList.isVisible);
    assert.notOk(page.details.leadershipExpanded.leadershipManager.isVisible);
  });

  test('manage leadership', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });
    await page.details.leadershipExpanded.manage();
    const manager = page.details.leadershipExpanded.leadershipManager;

    const { selectedAdministrators, selectedStudentAdvisors } = manager;

    assert.strictEqual(selectedAdministrators.length, 2);
    assert.strictEqual(selectedAdministrators[0].text, '3 guy M. Mc3son');
    assert.strictEqual(selectedAdministrators[1].text, '4 guy M. Mc4son');
    assert.strictEqual(selectedStudentAdvisors.length, 1);
    assert.strictEqual(selectedStudentAdvisors[0].text, '5 guy M. Mc5son');

    await selectedAdministrators[1].remove();
    await selectedStudentAdvisors[0].remove();

    await manager.administratorSearch.search('guy');
    await manager.administratorSearch.results[0].add();
    await manager.studentAdvisorSearch.search('guy');
    await manager.studentAdvisorSearch.results[0].add();

    assert.strictEqual(selectedAdministrators.length, 2);
    assert.strictEqual(selectedAdministrators[0].text, '0 guy M. Mc0son');
    assert.strictEqual(selectedAdministrators[1].text, '3 guy M. Mc3son');

    assert.strictEqual(selectedStudentAdvisors.length, 1);
    assert.strictEqual(selectedStudentAdvisors[0].text, '0 guy M. Mc0son');
  });

  test('cancel leadership changes', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });
    await page.details.leadershipExpanded.manage();
    const manager = page.details.leadershipExpanded.leadershipManager;
    const { selectedAdministrators, selectedStudentAdvisors } = manager;
    await selectedAdministrators[1].remove();
    await selectedStudentAdvisors[0].remove();

    await manager.administratorSearch.search('guy');
    await manager.administratorSearch.results[1].add();

    await manager.studentAdvisorSearch.search('guy');
    await manager.studentAdvisorSearch.results[1].add();

    await page.details.leadershipExpanded.cancel();
    const { administrators, studentAdvisors } = page.details.leadershipExpanded.leadershipList;

    assert.strictEqual(administrators.length, 2);
    assert.strictEqual(administrators[0].text, '3 guy M. Mc3son');
    assert.strictEqual(administrators[1].text, '4 guy M. Mc4son');

    assert.strictEqual(studentAdvisors.length, 1);
    assert.strictEqual(studentAdvisors[0].text, '5 guy M. Mc5son');
  });

  test('save leadership changes', async function (assert) {
    await page.visit({
      courseId: 1,
      sessionId: 1,
      sessionLeadershipDetails: true,
    });
    await page.details.leadershipExpanded.manage();
    const manager = page.details.leadershipExpanded.leadershipManager;
    const { selectedAdministrators, selectedStudentAdvisors } = manager;
    await selectedAdministrators[1].remove();
    await selectedStudentAdvisors[0].remove();

    await manager.administratorSearch.search('guy');
    await manager.administratorSearch.results[1].add();
    await manager.studentAdvisorSearch.search('guy');
    await manager.studentAdvisorSearch.results[1].add();

    await page.details.leadershipExpanded.save();
    const { administrators, studentAdvisors } = page.details.leadershipExpanded.leadershipList;

    assert.strictEqual(administrators.length, 2);
    assert.strictEqual(administrators[0].text, '1 guy M. Mc1son');
    assert.strictEqual(administrators[1].text, '3 guy M. Mc3son');

    assert.strictEqual(studentAdvisors.length, 1);
    assert.strictEqual(studentAdvisors[0].text, '1 guy M. Mc1son');
  });
});

import { test, expect } from './helpers/expect.mjs';
import { approvedChecklists, actionDomId, checklistProgressView } from '../src/lib/checklist-view.ts';
const valid = (overrides = {}) => ({
    id: 'synthetic-checklist',
    revision: '2026-11-28',
    title: 'Synthetic approved checklist',
    route: '/checklists/synthetic-checklist/',
    locale: 'en-IN',
    jurisdiction: 'IN',
    lessonId: 'synthetic-lesson',
    lessonRevision: '2026-11-28',
    actions: [
        { id: 'step-one', text: 'Do the first synthetic step.', claimIds: ['claim-1'] },
        { id: 'step-two', text: 'Do the second synthetic step.', claimIds: ['claim-2'] }
    ],
    review: { reviewer: 'fixture', method: 'qualified-human', independent: true },
    ...overrides
});
test.describe('checklist view model (pure)', () => {
    test('an empty registry yields no checklists', () => {
        expect(approvedChecklists({ checklists: [] })).toEqual([]);
        expect(approvedChecklists({})).toEqual([]);
        expect(approvedChecklists(null)).toEqual([]);
        expect(approvedChecklists('nope')).toEqual([]);
    });
    test('a well-formed record is exposed with its actions', () => {
        const views = approvedChecklists({ checklists: [valid()] });
        expect(views).toHaveLength(1);
        expect(views[0].id).toBe('synthetic-checklist');
        expect(views[0].actions).toHaveLength(2);
        expect(views[0].actions[0]).toEqual({
            id: 'step-one',
            text: 'Do the first synthetic step.',
            claimIds: ['claim-1']
        });
    });
    test('records missing required fields are dropped rather than half-rendered', () => {
        const bad = [
            valid({ id: 'BAD ID' }),
            valid({ route: '/elsewhere/' }),
            valid({ title: '   ' }),
            valid({ actions: [] }),
            valid({ actions: [{ id: 'step-one', text: 'No claims.', claimIds: [] }] }),
            valid({ locale: '' })
        ];
        expect(approvedChecklists({ checklists: bad })).toEqual([]);
    });
    test('duplicate checklist ids keep only the first', () => {
        const views = approvedChecklists({ checklists: [valid(), valid({ title: 'Duplicate' })] });
        expect(views).toHaveLength(1);
        expect(views[0].title).toBe('Synthetic approved checklist');
    });
    test('progress counts only known action ids and ignores unknown ones', () => {
        const actions = approvedChecklists({ checklists: [valid()] })[0].actions;
        expect(checklistProgressView(actions, [])).toEqual({ total: 2, completed: 0, percent: 0, complete: false });
        expect(checklistProgressView(actions, ['step-one', 'step-one', 'unknown'])).toEqual({
            total: 2,
            completed: 1,
            percent: 50,
            complete: false
        });
        expect(checklistProgressView(actions, ['step-one', 'step-two'])).toEqual({
            total: 2,
            completed: 2,
            percent: 100,
            complete: true
        });
        expect(checklistProgressView([], [])).toEqual({ total: 0, completed: 0, percent: 0, complete: false });
    });
    test('action DOM ids are stable and collision-free', () => {
        expect(actionDomId('a', 'b')).toBe('checklist~a~b');
        expect(actionDomId('a-b', 'c')).not.toBe(actionDomId('a', 'b-c'));
    });
});

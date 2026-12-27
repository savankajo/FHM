import test from 'node:test';
import assert from 'node:assert/strict';
import { bookSearchKey, parseDeviceReference, bibleAnnotationOwner, buildBiblePassageHref, previousBibleStage } from './bible-annotations.ts';

test('reverses Bible navigation exactly one stage at a time', () => {
    assert.equal(previousBibleStage('verse'), 'chapter');
    assert.equal(previousBibleStage('chapter'), 'book');
    assert.equal(previousBibleStage('book'), 'bible');
    assert.equal(previousBibleStage('bible'), null);
});

test('builds a deep link to the exact ordered verse selection', () => {
    assert.equal(
        buildBiblePassageHref({ version: 'NIV', chapterId: 'JHN.3', verses: [16, 18, 21], returnTo: '/profile/bible-notes' }),
        '/bible?version=NIV&chapter=JHN.3&verses=16%2C18%2C21&returnTo=%2Fprofile%2Fbible-notes',
    );
});

test('requires and preserves an explicit signed-in owner scope', () => {
    assert.deepEqual(bibleAnnotationOwner(' user-a '), { userId: 'user-a' });
    assert.notDeepEqual(bibleAnnotationOwner('user-a'), bibleAnnotationOwner('user-b'));
    assert.throws(() => bibleAnnotationOwner('  '), /owner is required/);
});

test('searches Arabic without vowel marks and English without case', () => {
    assert.equal(bookSearchKey('ٱلتَّكْوِينُ'), bookSearchKey('التكوين'));
    assert.equal(bookSearchKey('  JOHN '), 'john');
});

test('device annotations preserve ranges and reject broken references', () => {
    assert.deepEqual(parseDeviceReference('AVD:1CO.13:7,4,5'), { version: 'AVD', chapterId: '1CO.13', verses: [4,5,7] });
    assert.equal(parseDeviceReference('NIV:JHN.3:0'), null);
    assert.equal(parseDeviceReference('NIV:JHN.3:1,'), null);
});

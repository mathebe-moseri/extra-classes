export const frac = (top: string, bottom: string) =>
  `<span class="frac"><span>${top}</span><span>${bottom}</span></span>`;
export const divLeft = (a: string, b: string, c: string) => frac(frac(a, b), c);
export const divRight = (a: string, b: string, c: string) => frac(a, frac(b, c));

export const LESSONS: any[] = [
    {
      title: 'Step 1 · Learn',
      name: 'Commutative property',
      definition: 'The <strong class="ex-hl">commutative property</strong>  says you can swap the numbers when you add or multiply, and the answer stays the same.',
      remember: [
        'It works <strong>only</strong> with addition and multiplication: <span class="hl-yes">a&nbsp;+&nbsp;b = b&nbsp;+&nbsp;a</span> and <span class="hl-yes">a&nbsp;×&nbsp;b = b&nbsp;×&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;b&nbsp;≠&nbsp;b&nbsp;−&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', 'b') + '&nbsp;≠&nbsp;' + frac('b', 'a') + '</span>'
      ],

      questions: [
        {
          question: 'The rule is a\u00A0+\u00A0b\u00A0=\u00A0b\u00A0+\u00A0a. Let a\u00A0=\u00A02 and b\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2 + 3 = 5',
            'B.\u00A0\u00A0 3 + 2 = 5',
            'C.\u00A0\u00A0 3 + 2 = 5 = 2 + 3',
            'D.\u00A0\u00A0 5 = 3 + 2',
            'E.\u00A0\u00A0 5 = 2 + 3',
            'F.\u00A0\u00A0 5 = 5',
            'G.\u00A0\u00A0 b + a = a + b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping a and b never changes the answer: 2 + 3 = 3 + 2 = 5.'
        },
        {
          question: 'The rule is a\u00A0×\u00A0b\u00A0=\u00A0b\u00A0×\u00A0a. Let a\u00A0=\u00A02 and b\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2 × 3 = 6',
            'B.\u00A0\u00A0 3 × 2 = 6',
            'C.\u00A0\u00A0 3 × 2 = 6 = 2 × 3',
            'D.\u00A0\u00A0 6 = 3 × 2',
            'E.\u00A0\u00A0 6 = 2 × 3',
            'F.\u00A0\u00A0 6 = 6',
            'G.\u00A0\u00A0 b × a = a × b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping a and b never changes the answer: 2 × 3 = 3 × 2 = 6.'
        },
        {
          question: '<span class="hl-swap">Subtraction cannot be swapped.</span> Let a\u00A0=\u00A02 and b\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 4 − 2 = 2',
            'B.\u00A0\u00A0 2 − 4 ≠ 2',
            'C.\u00A0\u00A0 2 − 4 ≠ 4 − 2',
            'D.\u00A0\u00A0 2 − 4 = −2',
            'E.\u00A0\u00A0 4 − 2 ≠ −2',
            'F.\u00A0\u00A0 4 − 2 ≠ 2 − 4',
            'G.\u00A0\u00A0 b − a ≠ a − b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping the numbers changes the answer when you subtract: 2 − 4 = −2 but 4 − 2 = 2.'
        },
        {
          question: '<span class="hl-swap">Division cannot be swapped.</span> Let a\u00A0=\u00A02 and b\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 ${frac('4', '2')} = 2`,
            `B.\u00A0\u00A0 ${frac('2', '4')} ≠ 2`,
            `C.\u00A0\u00A0 ${frac('2', '4')} ≠ ${frac('4', '2')}`,
            `D.\u00A0\u00A0 ${frac('2', '4')} = 0.5`,
            `E.\u00A0\u00A0 ${frac('4', '2')} ≠ 0.5`,
            `F.\u00A0\u00A0 ${frac('4', '2')} ≠ ${frac('2', '4')}`,
            `G.\u00A0\u00A0 ${frac('b', 'a')} ≠ ${frac('a', 'b')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Swapping the numbers changes the answer when you divide: ${frac('2', '4')} = 0.5 but ${frac('4', '2')} = 2.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Associative property',
      definition: 'The <strong class="ex-hl">associative property</strong>  says that when you add or multiply three numbers, it does not matter which two you group first.',
      remember: [
        'It works <strong>only</strong> with addition and multiplication: <span class="hl-yes">(a&nbsp;+&nbsp;b)&nbsp;+&nbsp;c = a&nbsp;+&nbsp;(b&nbsp;+&nbsp;c)</span> and <span class="hl-yes">(a&nbsp;×&nbsp;b)&nbsp;×&nbsp;c = a&nbsp;×&nbsp;(b&nbsp;×&nbsp;c)</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">(a&nbsp;−&nbsp;b)&nbsp;−&nbsp;c&nbsp;≠&nbsp;a&nbsp;−&nbsp;(b&nbsp;−&nbsp;c)</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + divLeft('a', 'b', 'c') + '&nbsp;≠&nbsp;' + divRight('a', 'b', 'c') + '</span>'
      ],
      questions: [
        {
          question: 'The rule is (a\u00A0+\u00A0b)\u00A0+\u00A0c\u00A0=\u00A0a\u00A0+\u00A0(b\u00A0+\u00A0c). Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (2 + 3) + 4 = 9',
            'B.\u00A0\u00A0 2 + (3 + 4) = 9',
            'C.\u00A0\u00A0 (2 + 3) + 4 = 2 + (3 + 4)',
            'D.\u00A0\u00A0 9 = (2 + 3) + 4',
            'E.\u00A0\u00A0 9 = 2 + (3 + 4)',
            'F.\u00A0\u00A0 9 = 9',
            'G.\u00A0\u00A0 (a + b) + c = a + (b + c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping never changes the answer: (2 + 3) + 4 = 2 + (3 + 4) = 9.'
        },
        {
          question: 'The rule is (a\u00A0×\u00A0b)\u00A0×\u00A0c\u00A0=\u00A0a\u00A0×\u00A0(b\u00A0×\u00A0c). Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (2 × 3) × 4 = 24',
            'B.\u00A0\u00A0 2 × (3 × 4) = 24',
            'C.\u00A0\u00A0 (2 × 3) × 4 = 2 × (3 × 4)',
            'D.\u00A0\u00A0 24 = (2 × 3) × 4',
            'E.\u00A0\u00A0 24 = 2 × (3 × 4)',
            'F.\u00A0\u00A0 24 = 24',
            'G.\u00A0\u00A0 (a × b) × c = a × (b × c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping never changes the answer: (2 × 3) × 4 = 2 × (3 × 4) = 24.'
        },
        {
          question: '<span class="hl-swap">Subtraction cannot be regrouped.</span> Let a\u00A0=\u00A08, b\u00A0=\u00A04 and c\u00A0=\u00A02. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (8 − 4) − 2 = 2',
            'B.\u00A0\u00A0 8 − (4 − 2) ≠ 2',
            'C.\u00A0\u00A0 (8 − 4) − 2 ≠ 8 − (4 − 2)',
            'D.\u00A0\u00A0 8 − (4 − 2) = 6',
            'E.\u00A0\u00A0 (8 − 4) − 2 ≠ 6',
            'F.\u00A0\u00A0 8 − (4 − 2) ≠ (8 − 4) − 2',
            'G.\u00A0\u00A0 (a − b) − c ≠ a − (b − c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping changes the answer when you subtract: (8 − 4) − 2 = 2 but 8 − (4 − 2) = 6.'
        },
        {
          question: '<span class="hl-swap">Division cannot be regrouped.</span> Let a\u00A0=\u00A08, b\u00A0=\u00A04 and c\u00A0=\u00A02. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 ${divLeft('8', '4', '2')} = 1`,
            `B.\u00A0\u00A0 ${divRight('8', '4', '2')} ≠ 1`,
            `C.\u00A0\u00A0 ${divLeft('8', '4', '2')} ≠ ${divRight('8', '4', '2')}`,
            `D.\u00A0\u00A0 ${divRight('8', '4', '2')} = 4`,
            `E.\u00A0\u00A0 ${divLeft('8', '4', '2')} ≠ 4`,
            `F.\u00A0\u00A0 ${divRight('8', '4', '2')} ≠ ${divLeft('8', '4', '2')}`,
            `G.\u00A0\u00A0 ${divLeft('a', 'b', 'c')} ≠ ${divRight('a', 'b', 'c')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Regrouping changes the answer when you divide: ${divLeft('8', '4', '2')} = 1 but ${divRight('8', '4', '2')} = 4.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Distributive property',
      definition: 'The <strong class="ex-hl">distributive property</strong>  says you can multiply a number by each part inside a bracket, and the answer stays the same.',
      remember: [
        'It works <strong>only</strong> when you multiply a bracket of additions or subtractions: <span class="hl-yes">a(b&nbsp;+&nbsp;c) = a&nbsp;×&nbsp;b&nbsp;+&nbsp;a&nbsp;×&nbsp;c</span> and <span class="hl-yes">a(b&nbsp;−&nbsp;c) = a&nbsp;×&nbsp;b&nbsp;−&nbsp;a&nbsp;×&nbsp;c</span>',
        'It does <strong>NOT</strong> work when the bracket is a multiplication: <span class="hl-no">a(b&nbsp;×&nbsp;c)&nbsp;≠&nbsp;(a&nbsp;×&nbsp;b)&nbsp;×&nbsp;(a&nbsp;×&nbsp;c)</span>',
        'It does <strong>NOT</strong> work when the bracket contains division: <span class="hl-no">a(' + frac('b', 'c') + ')&nbsp;≠&nbsp;' + frac('ab', 'ac') + '</span>'
      ],
      questions: [
        {
          question: 'The rule is a(b\u00A0+\u00A0c)\u00A0=\u00A0a\u00A0×\u00A0b\u00A0+\u00A0a\u00A0×\u00A0c. Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(3 + 4) = 14',
            'B.\u00A0\u00A0 2 × 3 + 2 × 4 = 14',
            'C.\u00A0\u00A0 2(3 + 4) = 2 × 3 + 2 × 4',
            'D.\u00A0\u00A0 14 = 2(3 + 4)',
            'E.\u00A0\u00A0 14 = 2 × 3 + 2 × 4',
            'F.\u00A0\u00A0 14 = 14',
            'G.\u00A0\u00A0 a(b + c) = a × b + a × c'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. The 2 multiplies both numbers in the bracket: 2(3 + 4) = 2 × 3 + 2 × 4 = 14.'
        },
        {
          question: 'The rule is a(b\u00A0−\u00A0c)\u00A0=\u00A0a\u00A0×\u00A0b\u00A0−\u00A0a\u00A0×\u00A0c. Let a\u00A0=\u00A02, b\u00A0=\u00A05 and c\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(5 − 3) = 4',
            'B.\u00A0\u00A0 2 × 5 − 2 × 3 = 4',
            'C.\u00A0\u00A0 2(5 − 3) = 2 × 5 − 2 × 3',
            'D.\u00A0\u00A0 4 = 2(5 − 3)',
            'E.\u00A0\u00A0 4 = 2 × 5 − 2 × 3',
            'F.\u00A0\u00A0 4 = 4',
            'G.\u00A0\u00A0 a(b − c) = a × b − a × c'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. The 2 multiplies both numbers in the bracket: 2(5 − 3) = 2 × 5 − 2 × 3 = 4.'
        },
        {
          question: '<span class="hl-swap">A multiplication bracket cannot be distributed.</span> Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(3 × 4) = 24',
            'B.\u00A0\u00A0 (2 × 3) × (2 × 4) ≠ 24',
            'C.\u00A0\u00A0 2(3 × 4) ≠ (2 × 3) × (2 × 4)',
            'D.\u00A0\u00A0 (2 × 3) × (2 × 4) = 48',
            'E.\u00A0\u00A0 2(3 × 4) ≠ 48',
            'F.\u00A0\u00A0 (2 × 3) × (2 × 4) ≠ 2(3 × 4)',
            'G.\u00A0\u00A0 a(b × c) ≠ (a × b) × (a × c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Distributing changes the answer when the bracket is a multiplication: 2(3 × 4) = 24 but (2 × 3) × (2 × 4) = 48.'
        },
        {
          question: '<span class="hl-swap">A bracket that contains division cannot be distributed.</span> Let a\u00A0=\u00A02, b\u00A0=\u00A04 and c\u00A0=\u00A06. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 2 × (${frac('4', '6')}) = ${frac('4', '3')}`,
            `B.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} ≠ ${frac('4', '3')}`,
            `C.\u00A0\u00A0 2 × (${frac('4', '6')}) ≠ ${frac('2 × 4', '2 × 6')}`,
            `D.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} = ${frac('2', '3')}`,
            `E.\u00A0\u00A0 2 × (${frac('4', '6')}) ≠ ${frac('2', '3')}`,
            `F.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} ≠ 2 × (${frac('4', '6')})`,
            `G.\u00A0\u00A0 a × (${frac('b', 'c')}) ≠ ${frac('a × b', 'a × c')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Distributing changes the answer when the bracket contains division: 2 × (${frac('4', '6')}) = ${frac('4', '3')} but ${frac('2 × 4', '2 × 6')} = ${frac('2', '3')}.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Additive identity property',
      definition: 'The <strong class="ex-hl">additive identity property</strong> says that when you add 0 to a, nothing changes. You get a.',
      remember: [
        'It works with <strong>addition</strong>: <span class="hl-yes">0&nbsp;+&nbsp;a = a</span> and <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'It works with <strong>subtraction</strong> only one way: <span class="hl-yes">a&nbsp;−&nbsp;0 = a</span> but <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;0&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('0', 'a') + '&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is a + 0?',
          options: ['0', 'a', '0a', '1'],
          correct: 1,
          explanation: 'Adding 0 changes nothing, so 0 + a = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 + a = a', '0 + 8 = 8', 'a + 0 = a', '0 + a = 0'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Adding 0 always gives the same number back. 0 + a is a, not 0.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplicative identity property',
      definition: 'The <strong class="ex-hl">multiplicative identity property</strong> says that when you multiply a by 1, nothing changes. You get a.',
      remember: [
        'It works with <strong>multiplication</strong>: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span> and <span class="hl-yes">a&nbsp;×&nbsp;1 = a</span>',
        'It works with <strong>division</strong> only one way: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span> but <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;1&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;1&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is a × 1?',
          options: ['1', 'a', '1 + a', '0'],
          correct: 1,
          explanation: 'Multiplying by 1 changes nothing, so 1 × a = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 × a = a', '1 × 9 = 9', 'a × 1 = a', '1 × a = 1'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Multiplying by 1 always gives the same number back. 1 × a is a, not 1.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Zero property of multiplication',
      definition: 'The <strong class="ex-hl">zero property of multiplication</strong> says that when you multiply a by 0, the answer is always 0.',
      remember: [
        'It works with <strong>multiplication</strong>: <span class="hl-yes">0&nbsp;×&nbsp;a = 0</span> and <span class="hl-yes">a&nbsp;×&nbsp;0 = 0</span>',
        'It works with <strong>division</strong> only one way: <span class="hl-yes">' + frac('0', 'a') + '&nbsp;=&nbsp;0</span> but <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;0&nbsp;≠&nbsp;0</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;0&nbsp;≠&nbsp;0</span>'
      ],
      questions: [
        {
          question: 'What is 0 × a?',
          options: ['a', '0', '1', 'It is undefined'],
          correct: 1,
          explanation: 'Anything multiplied by 0 is 0, so 0 × a = 0.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 × a = 0', '0 × 25 = 0', 'a × 0 = 0', '0 × a = a'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Multiplying by 0 wipes out the number, so the answer is 0.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting 0 from a',
      definition: 'When you subtract <strong class="ex-hl">0</strong> from a, nothing changes. You get a.',
      remember: [
        '<span class="hl-yes">a&nbsp;−&nbsp;0 = a</span>',
        'It works with <strong>addition</strong> too: <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'It does <strong>NOT</strong> work the other way round: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;0&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>'
      ],
      questions: [
        {
          question: 'What is a − 0?',
          options: ['0', 'a', '−a', '1'],
          correct: 1,
          explanation: 'Taking 0 away changes nothing, so a − 0 = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['a − 0 = a', '9 − 0 = 9', '0 − a = a', 'a − 0 = 0'],
          answers: [0, 1],
          correct: -1,
          explanation: 'a − 0 = a and 9 − 0 = 9. But 0 − a is −a, not a, because you cannot swap when you subtract.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting a from 0',
      definition: 'When you subtract a from <strong class="ex-hl">0</strong>, you get the negative of a.',
      remember: [
        'It works with <strong>subtraction</strong>: <span class="hl-yes">0&nbsp;−&nbsp;a = −a</span>',
        'You cannot swap it: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;0</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">0&nbsp;+&nbsp;a&nbsp;≠&nbsp;−a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">0&nbsp;×&nbsp;a&nbsp;≠&nbsp;−a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('0', 'a') + '&nbsp;≠&nbsp;−a</span>'
      ],
      questions: [
        {
          question: 'What is 0 − a?',
          options: ['a', '−a', '0', '1'],
          correct: 1,
          explanation: '0 − a = −a. Starting at 0 and taking away a goes below zero.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 − a = −a', '0 − 7 = −7', '0 − a = a', 'a − 0 = a'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: '0 − a = −a and 0 − 7 = −7. Taking 0 away from a changes nothing: a − 0 = a.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Additive inverse',
      definition: 'The <strong class="ex-hl">additive inverse</strong> of a is −a. When you add a number and its additive inverse, the answer is 0.',
      remember: [
        '<span class="hl-yes">a&nbsp;+&nbsp;(−a) = 0</span>',
        'It works with <strong>subtraction</strong>: <span class="hl-yes">a&nbsp;−&nbsp;a = 0</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;(−a)&nbsp;≠&nbsp;0</span> (it gives −a<sup>2</sup>)',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', '−a') + '&nbsp;≠&nbsp;0</span> (it gives −1)'
      ],
      questions: [
        {
          question: 'What is 7 + (−7)?',
          options: ['14', '0', '−14', '1'],
          correct: 1,
          explanation: 'A number plus its additive inverse is always 0, so 7 + (−7) = 0.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['a + (−a) = 0', '5 − 5 = 0', 'a − a = a', '−a + a = 0'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'a + (−a) = 0, 5 − 5 = 0 and −a + a = 0. But a − a is 0, not a.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing 0 by a',
      definition: 'When you divide <strong class="ex-hl">0</strong> by a, the answer is 0 (as long as a is not 0).',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('0', 'a') + '&nbsp;=&nbsp;0</span> (a is not 0)',
        'It does <strong>NOT</strong> work the other way round: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">0&nbsp;×&nbsp;a = 0</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">0&nbsp;+&nbsp;a&nbsp;≠&nbsp;0</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;0</span>'
      ],
      questions: [
        {
          question: `What is ${frac('0', 'a')} (when a is not 0)?`,
          options: ['a', '0', 'It is undefined', '1'],
          correct: 1,
          explanation: `0 shared into a groups is still 0, so ${frac('0', 'a')} = 0.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('0', 'a')} = 0`,
            `${frac('0', '8')} = 0`,
            `${frac('0', 'a')} = a`,
            `${frac('0', '5')} is undefined`
          ],
          answers: [0, 1],
          correct: -1,
          explanation: `${frac('0', 'a')} = 0 and ${frac('0', '8')} = 0. These are fine, they are not undefined.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing by zero',
      definition: 'You can <strong class="ex-hl">NOT</strong> divide a by 0. The answer is undefined.',
      remember: [
        'Only <strong>division</strong> breaks: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'Addition is fine: <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'Subtraction is fine: <span class="hl-yes">a&nbsp;−&nbsp;0 = a</span>',
        'Multiplication is fine: <span class="hl-yes">a&nbsp;×&nbsp;0 = 0</span>'
      ],
      questions: [
        {
          question: `What do we say about ${frac('8', '0')}?`,
          options: ['It equals 0', 'It equals 8', 'It is undefined', 'It equals 1'],
          correct: 2,
          explanation: 'You cannot divide by 0, so the answer is undefined.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('8', '0')} is undefined`,
            `${frac('a', '0')} = 0`,
            `${frac('0', '8')} = 0`,
            `${frac('8', '0')} = 8`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `${frac('8', '0')} is undefined, but ${frac('0', '8')} = 0. The 0 on top is fine. The 0 at the bottom is not.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Adding 1 to a',
      definition: 'When you add <strong class="ex-hl">1</strong> to a, the 1 stays in the expression. Nothing disappears.',
      remember: [
        'With <strong>addition</strong> the 1 stays and you can swap: <span class="hl-yes">1&nbsp;+&nbsp;a = a&nbsp;+&nbsp;1</span>',
        'With <strong>subtraction</strong> the 1 stays, but you cannot swap: <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;1</span>',
        'With <strong>multiplication</strong> the 1 disappears: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span>',
        'With <strong>division</strong> the 1 only disappears at the bottom: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span> but <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is 1 + a?',
          options: ['a', 'a + 1', '1a', '1'],
          correct: 1,
          explanation: 'Adding 1 to a gives 1 + a. The 1 stays in the expression.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 + a = a + 1', '1 + a = a', 'a + 1 = 1 + a', '1 + a = 1'],
          answers: [0, 2],
          correct: -1,
          explanation: 'You can swap the order when you add, so 1 + a = a + 1. But 1 + a is not a, and it is not 1.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting a from 1',
      definition: 'When you subtract a from <strong class="ex-hl">1</strong>, the 1 stays in the expression.',
      remember: [
        'It works with <strong>subtraction</strong>: <span class="hl-yes">1&nbsp;−&nbsp;a = −a&nbsp;+&nbsp;1</span>',
        'You cannot swap it: <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;1</span>',
        'Addition can swap: <span class="hl-yes">1&nbsp;+&nbsp;a = a&nbsp;+&nbsp;1</span>',
        'Multiplication, the 1 disappears: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span>',
        'Division cannot swap: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;' + frac('a', '1') + '</span>'
      ],
      questions: [
        {
          question: 'Which of these is the same as 1 − a?',
          options: ['−a + 1', 'a − 1', 'a', '−1'],
          correct: 0,
          explanation: '1 − a = −a + 1. The order changes, but the minus stays with a. It is not the same as a − 1.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 − a = −a + 1', '1 − a = a − 1', '−a + 1 = 1 − a', '1 − a = a'],
          answers: [0, 2],
          correct: -1,
          explanation: '1 − a = −a + 1, so −a + 1 = 1 − a as well. But 1 − a is not a − 1, because you cannot swap the numbers when you subtract.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing 1 by a',
      definition: 'When you divide <strong class="ex-hl">1</strong> by a, you get a fraction with 1 on top and a at the bottom.',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('1', 'a') + '&nbsp;=&nbsp;a<sup>−1</sup></span>',
        'You cannot swap it: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;' + frac('a', '1') + '</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">a&nbsp;×&nbsp;' + frac('1', 'a') + '&nbsp;=&nbsp;1</span>',
        'It is <strong>NOT</strong> addition or subtraction (in general): <span class="hl-no">1&nbsp;+&nbsp;a&nbsp;≠&nbsp;' + frac('1', 'a') + '</span> and <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;' + frac('1', 'a') + '</span>'
      ],
      questions: [
        {
          question: `What is ${frac('1', 'a')}?`,
          options: [frac('1', 'a'), frac('a', '1'), 'a', '1'],
          correct: 0,
          explanation: `1 ÷ a is ${frac('1', 'a')}. The first number goes on top.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `a<sup>−1</sup> = ${frac('1', 'a')}`,
            `${frac('1', 'a')} = a`,
            `${frac('1', '4')} = 0.25`,
            `${frac('1', 'a')} = ${frac('a', '1')}`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `${frac('1', 'a')} stays as ${frac('1', 'a')}. It is not a, and it is not ${frac('a', '1')}, because you cannot swap when you divide.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing a by 1',
      definition: 'When you divide a by <strong class="ex-hl">1</strong>, nothing changes. You get a.',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span>',
        'You cannot swap it: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">a&nbsp;×&nbsp;1 = a</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;1&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;1&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: `What is ${frac('a', '1')}?`,
          options: ['a', '1', frac('1', 'a'), '0'],
          correct: 0,
          explanation: `Dividing by 1 changes nothing, so ${frac('a', '1')} = a.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('a', '1')} = a`,
            `${frac('9', '1')} = 9`,
            `${frac('a', '1')} = 1`,
            `${frac('a', '1')} = ${frac('1', 'a')}`
          ],
          answers: [0, 1],
          correct: -1,
          explanation: `${frac('a', '1')} = a and ${frac('9', '1')} = 9. It is not ${frac('1', 'a')}, because you cannot swap when you divide.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplicative inverse',
      definition: 'The <strong class="ex-hl">multiplicative inverse</strong> (reciprocal) of a is ' + frac('1', 'a') + '. When you multiply a number by its reciprocal, the answer is 1.',
      remember: [
        '<span class="hl-yes">a&nbsp;×&nbsp;' + frac('1', 'a') + '&nbsp;=&nbsp;1</span> (when a is not 0)',
        '<span class="hl-yes">' + frac('a', 'a') + '&nbsp;=&nbsp;1</span> (when a is not 0)',
        'Zero has <strong>NO</strong> reciprocal: <span class="hl-no">' + frac('1', '0') + '&nbsp;is undefined</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;' + frac('1', 'a') + '&nbsp;≠&nbsp;1</span> (in general)',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;a&nbsp;=&nbsp;0, not 1</span>'
      ],
      questions: [
        {
          question: `What is 5 × ${frac('1', '5')}?`,
          options: ['0', '1', '5', '25'],
          correct: 1,
          explanation: `A number times its reciprocal is always 1, so 5 × ${frac('1', '5')} = 1.`
        },
        {
          question: 'Tick all the true statements (a is not 0).',
          multi: true,
          options: [
            `a × ${frac('1', 'a')} = 1`,
            `${frac('a', 'a')} = 1`,
            `${frac('7', '7')} = 0`,
            `The reciprocal of 4 is ${frac('1', '4')}`
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: `Any number divided by itself is 1, so ${frac('7', '7')} = 1, not 0. The reciprocal of 4 is ${frac('1', '4')}.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplying with negatives',
      definition: 'When you multiply with <strong class="ex-hl">negative numbers</strong>, the signs decide whether the answer is positive or negative.',
      remember: [
        '<span class="hl-yes">(−a)(−b)&nbsp;=&nbsp;ab</span> (negative × negative = positive)',
        '<span class="hl-yes">(−a)(b)&nbsp;=&nbsp;−ab</span> (negative × positive = negative)',
        '<span class="hl-yes">−1&nbsp;×&nbsp;a&nbsp;=&nbsp;−a</span> and <span class="hl-yes">−(−a)&nbsp;=&nbsp;a</span>',
        'It does <strong>NOT</strong> work like this: <span class="hl-no">(−a)(−b)&nbsp;≠&nbsp;−ab</span>',
        'With <strong>addition</strong>, two negatives stay negative: <span class="hl-yes">(−a)&nbsp;+&nbsp;(−b) = −(a&nbsp;+&nbsp;b)</span>',
        'With <strong>subtraction</strong>, taking away a negative adds: <span class="hl-yes">(−a)&nbsp;−&nbsp;(−b) = −a&nbsp;+&nbsp;b</span>',
        'With <strong>division</strong>, the same sign rules as multiplication: <span class="hl-yes">' + frac('−a', '−b') + '&nbsp;=&nbsp;' + frac('a', 'b') + '</span> and <span class="hl-yes">' + frac('−a', 'b') + '&nbsp;=&nbsp;−' + frac('a', 'b') + '</span>'
      ],
      questions: [
        {
          question: 'What is (−3) × (−4)?',
          options: ['−12', '12', '−7', '7'],
          correct: 1,
          explanation: 'A negative times a negative is positive, so (−3)(−4) = 12.'
        },
        {
          question: 'What is −1 × a?',
          options: ['a', '−a', '1', '−1'],
          correct: 1,
          explanation: 'Multiplying by −1 flips the sign, so −1 × a = −a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['(−2)(−5) = 10', '(−2)(5) = −10', '−(−6) = 6', '(−3)(−3) = −9'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: '(−3)(−3) = 9, not −9. Two negatives multiplied always give a positive.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Minus in front of a bracket',
      definition: 'A <strong class="ex-hl">minus sign in front of a bracket</strong> changes the sign of every term inside the bracket.',
      remember: [
        '<span class="hl-yes">−(a&nbsp;+&nbsp;b)&nbsp;=&nbsp;−a&nbsp;−&nbsp;b</span>',
        '<span class="hl-yes">−(a&nbsp;−&nbsp;b)&nbsp;=&nbsp;−a&nbsp;+&nbsp;b</span>',
        'It does <strong>NOT</strong> only change the first term: <span class="hl-no">−(a&nbsp;+&nbsp;b)&nbsp;≠&nbsp;−a&nbsp;+&nbsp;b</span>',
        'With <strong>multiplication</strong>, only one factor changes sign: <span class="hl-yes">−(a&nbsp;×&nbsp;b) = (−a)&nbsp;×&nbsp;b</span> but <span class="hl-no">−(a&nbsp;×&nbsp;b)&nbsp;≠&nbsp;(−a)(−b)</span>',
        'With <strong>division</strong>, only the top or the bottom changes sign: <span class="hl-yes">−' + frac('a', 'b') + '&nbsp;=&nbsp;' + frac('−a', 'b') + '</span> but <span class="hl-no">−' + frac('a', 'b') + '&nbsp;≠&nbsp;' + frac('−a', '−b') + '</span>'
      ],
      questions: [
        {
          question: 'What is −(x + 3)?',
          options: ['−x + 3', '−x − 3', 'x − 3', '−x'],
          correct: 1,
          explanation: 'The minus changes both signs: −(x + 3) = −x − 3. It is the same as −1 × (x + 3).'
        },
        {
          question: 'What is −(5 − y)?',
          options: ['−5 − y', '−5 + y', '5 + y', '5 − y'],
          correct: 1,
          explanation: 'The minus changes both signs: −(5 − y) = −5 + y.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['−(a + b) = −a − b', '−(a − b) = −a + b', '−(a + b) = −a + b', '−(2 + 3) = −2 − 3'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'Every term inside the bracket changes sign. −(a + b) = −a − b, not −a + b.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Zero product property',
      definition: 'The <strong class="ex-hl">zero product property</strong> says that if two numbers multiply to give 0, then at least one of them must be 0.',
      remember: [
        '<span class="hl-yes">If a&nbsp;×&nbsp;b = 0, then a = 0 or b = 0</span>',
        '<span class="hl-yes">If (x&nbsp;−&nbsp;2)(x&nbsp;+&nbsp;3) = 0, then x&nbsp;−&nbsp;2 = 0 or x&nbsp;+&nbsp;3 = 0</span>',
        'It only works when the answer is 0: <span class="hl-no">If a&nbsp;×&nbsp;b = 6, it does NOT mean a = 6 or b = 6</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;b = 0 does NOT mean a = 0 or b = 0</span> (3&nbsp;+&nbsp;(−3) = 0)',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;b = 0 does NOT mean a = 0 or b = 0</span> (5&nbsp;−&nbsp;5 = 0)',
        'With <strong>division</strong>, only the top can be 0: <span class="hl-yes">If ' + frac('a', 'b') + '&nbsp;=&nbsp;0, then a = 0</span> (b is not 0)'
      ],
      questions: [
        {
          question: 'If (x − 4)(x + 1) = 0, what are the possible values of x?',
          options: ['4 only', '−1 only', '4 or −1', '0'],
          correct: 2,
          explanation: 'Either x − 4 = 0, so x = 4, or x + 1 = 0, so x = −1.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'If a × b = 0, then a = 0 or b = 0',
            'If a × b = 0, then a and b must both be 0',
            'If 3m = 0, then m = 0',
            'If x × y = 12, then x = 12 or y = 12'
          ],
          answers: [0, 2],
          correct: -1,
          explanation: 'Only one of them has to be 0. And the rule only works when the product is 0, not 12.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Division over addition',
      definition: 'When the <strong class="ex-hl">top</strong> of a fraction has an addition or subtraction, you can split it into separate fractions with the same bottom.',
      remember: [
        '<span class="hl-yes">' + frac('a + b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;+&nbsp;' + frac('b', 'c') + '</span>',
        '<span class="hl-yes">' + frac('a − b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;−&nbsp;' + frac('b', 'c') + '</span>',
        'With <strong>multiplication</strong> on top you can share the division: <span class="hl-yes">' + frac('a × b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;×&nbsp;b</span>',
        'With <strong>division</strong> at the bottom you can split it: <span class="hl-yes">' + frac('a', 'b × c') + '&nbsp;=&nbsp;' + divLeft('a', 'b', 'c') + '</span>',
        'It does <strong>NOT</strong> work for the bottom: <span class="hl-no">' + frac('c', 'a + b') + '&nbsp;≠&nbsp;' + frac('c', 'a') + '&nbsp;+&nbsp;' + frac('c', 'b') + '</span>'
      ],
      questions: [
        {
          question: `Which is the same as ${frac('6 + 9', '3')}?`,
          options: [
            `${frac('6', '3')} + ${frac('9', '3')}`,
            `${frac('6', '3')} + 9`,
            `6 + ${frac('9', '3')}`,
            `${frac('3', '6')} + ${frac('3', '9')}`
          ],
          correct: 0,
          explanation: `Each part on top is divided by 3: ${frac('6 + 9', '3')} = ${frac('6', '3')} + ${frac('9', '3')} = 2 + 3 = 5.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('8 + 4', '2')} = ${frac('8', '2')} + ${frac('4', '2')}`,
            `${frac('2', '4 + 4')} = ${frac('2', '4')} + ${frac('2', '4')}`,
            `${frac('a + b', 'c')} = ${frac('a', 'c')} + ${frac('b', 'c')}`,
            `${frac('c', 'a + b')} = ${frac('c', 'a')} + ${frac('c', 'b')}`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `You can only split the top. ${frac('2', '4 + 4')} = ${frac('2', '8')} = 0.25, but ${frac('2', '4')} + ${frac('2', '4')} = 1.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Properties of equality',
      definition: 'An equation is like a balanced scale. Whatever you do to <strong class="ex-hl">one side</strong>, you must do to the <strong class="ex-hl">other side</strong> to keep it balanced.',
      remember: [
        'If a = b, then <span class="hl-yes">a&nbsp;+&nbsp;c = b&nbsp;+&nbsp;c</span> and <span class="hl-yes">a&nbsp;−&nbsp;c = b&nbsp;−&nbsp;c</span>',
        'If a = b, then <span class="hl-yes">a&nbsp;×&nbsp;c = b&nbsp;×&nbsp;c</span> and <span class="hl-yes">' + frac('a', 'c') + '&nbsp;=&nbsp;' + frac('b', 'c') + '</span> (c is not 0)',
        'Doing something to only one side <strong>breaks</strong> the equation: <span class="hl-no">a&nbsp;=&nbsp;b does NOT mean a&nbsp;+&nbsp;c&nbsp;=&nbsp;b</span>'
      ],
      questions: [
        {
          question: 'To solve x + 5 = 12, what do we do to both sides?',
          options: ['Add 5', 'Subtract 5', 'Multiply by 5', 'Divide by 5'],
          correct: 1,
          explanation: 'Subtract 5 from both sides to undo the + 5: x = 12 − 5 = 7.'
        },
        {
          question: 'You have 3x = 18. What do you get when you divide both sides by 3?',
          options: ['x = 6', 'x = 15', 'x = 54', 'x = 21'],
          correct: 0,
          explanation: 'Divide both sides by 3: x = 18 ÷ 3 = 6.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'If a = b, then a + c = b + c',
            'If a = b, then 3a = 3b',
            'If a = b, then a + 2 = b',
            'If a = b, then a − c = b − c'
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'You must do the same thing to both sides. a + 2 = b changes only one side.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Exponent properties',
      definition: 'An <strong class="ex-hl">exponent</strong> tells you how many times to multiply a number by itself. Exponents of 1, 0 and negative numbers have special rules.',
      remember: [
        '<span class="hl-yes">a<sup>1</sup>&nbsp;=&nbsp;a</span>',
        '<span class="hl-yes">a<sup>0</sup>&nbsp;=&nbsp;1</span> (when a is not 0)',
        '<span class="hl-yes">a<sup>−n</sup>&nbsp;=&nbsp;' + frac('1', 'a<sup>n</sup>') + '</span>',
        'It does <strong>NOT</strong> work like this: <span class="hl-no">a<sup>0</sup>&nbsp;≠&nbsp;0</span>',
        'With <strong>multiplication</strong>, add the exponents: <span class="hl-yes">a<sup>m</sup>&nbsp;×&nbsp;a<sup>n</sup> = a<sup>m&nbsp;+&nbsp;n</sup></span>',
        'With <strong>division</strong>, subtract the exponents: <span class="hl-yes">a<sup>m</sup>&nbsp;÷&nbsp;a<sup>n</sup> = a<sup>m&nbsp;−&nbsp;n</sup></span>',
        'It does <strong>NOT</strong> work for addition or subtraction: <span class="hl-no">a<sup>m</sup>&nbsp;+&nbsp;a<sup>n</sup>&nbsp;≠&nbsp;a<sup>m&nbsp;+&nbsp;n</sup></span> and <span class="hl-no">a<sup>m</sup>&nbsp;−&nbsp;a<sup>n</sup>&nbsp;≠&nbsp;a<sup>m&nbsp;−&nbsp;n</sup></span>'
      ],
      questions: [
        {
          question: 'What is 5<sup>0</sup>?',
          options: ['0', '1', '5', 'Undefined'],
          correct: 1,
          explanation: 'Any number (except 0) with an exponent of 0 is 1, so 5<sup>0</sup> = 1.'
        },
        {
          question: 'What is 2<sup>−3</sup>?',
          options: [frac('1', '8'), '−8', '−6', frac('1', '6')],
          correct: 0,
          explanation: `A negative exponent means 1 over the number: 2<sup>−3</sup> = ${frac('1', '2<sup>3</sup>')} = ${frac('1', '8')}.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'a<sup>1</sup> = a',
            'a<sup>0</sup> = 1 (a is not 0)',
            'a<sup>0</sup> = 0',
            `a<sup>−1</sup> = ${frac('1', 'a')}`
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'a<sup>0</sup> is 1, not 0. A negative exponent gives the reciprocal.'
        }
      ]
    }
  ];
// BODMAS lessons for the Learn step.
// Same shape as the old LESSONS in learn-lessons.ts:
//   single answer: { question, options, correct, explanation, hint? }
//   tick all:      { question, multi: true, options, answers: [...], correct: -1, explanation }
// Rule for every example here: no two operations of the same level sit side by side
// (no + next to −, no × next to ÷), so the BODMAS order always decides the first step.

export const BODMAS_LESSONS: any[] = [
  {
    title: 'BODMAS rule',
    name: 'What BODMAS means',
    definition: 'The <strong class="ex-hl">BODMAS rule</strong> tells us the order to work in when a sum has more than one operation. We follow the order from the first letter to the last.',
    remember: [
      '<strong>B</strong>rackets, <strong>O</strong>rders (powers and roots), <strong>D</strong>ivision, <strong>M</strong>ultiplication, <strong>A</strong>ddition, <strong>S</strong>ubtraction',
      'Whatever comes first in BODMAS is worked out first.',
      'We always start with the brackets, because B comes before all the other operations.'
    ],
    questions: [
      {
        question: 'What does the letter O stand for in BODMAS?',
        options: ['Operations', 'Orders (powers and roots)', 'Odd numbers', 'Opposites'],
        correct: 1,
        explanation: 'O stands for Orders. Orders are powers like 3² and roots like √9.'
      },
      {
        question: 'Which one do we always work out first?',
        hint: 'Look at the first letter of BODMAS.',
        options: ['Division', 'Addition', 'Brackets', 'Orders'],
        correct: 2,
        explanation: 'B comes first in BODMAS, so we always start with the brackets.'
      },
      {
        question: 'In BODMAS, which comes first: division or addition?',
        options: [
          'Addition, because it is easier',
          'They come at the same time',
          'Division, because D comes before A',
          'It depends on the numbers'
        ],
        correct: 2,
        explanation: 'Whatever comes first in BODMAS is worked out first. D comes before A, so division comes before addition.'
      },
      {
        question: 'Tick all the true statements.',
        multi: true,
        options: [
          'B comes before all the other operations',
          'M comes before A',
          'S comes before D',
          'O comes before B'
        ],
        answers: [0, 1],
        correct: -1,
        explanation: 'B is the first letter, so it comes before everything. M comes before A. S comes after D, and O comes after B.'
      }
    ]
  },

  {
    title: 'BODMAS rule',
    name: 'Brackets first',
    definition: 'Brackets group numbers together. Whatever is <strong class="ex-hl">inside the brackets</strong> is worked out first, because B comes first in BODMAS.',
    remember: [
      '<span class="hl-yes">2&nbsp;×&nbsp;(3&nbsp;+&nbsp;4) = 2&nbsp;×&nbsp;7 = 14</span> (brackets first)',
      'It is <strong>NOT</strong> <span class="hl-no">2&nbsp;×&nbsp;3&nbsp;+&nbsp;4 = 10</span>',
      'Brackets can change the answer: <span class="hl-yes">(2&nbsp;+&nbsp;3)&nbsp;×&nbsp;4 = 20</span> but <span class="hl-yes">2&nbsp;+&nbsp;3&nbsp;×&nbsp;4 = 14</span>'
    ],
    questions: [
      {
        question: 'What do we work out first in 2 × (3 + 4)?',
        options: ['2 × 3', '3 + 4', '2 + 3', '2 × 4'],
        correct: 1,
        explanation: 'The brackets come first, because B is the first letter in BODMAS. 3 + 4 = 7.'
      },
      {
        question: 'What is 2 × (3 + 4)?',
        options: ['14', '10', '24', '9'],
        correct: 0,
        explanation: 'Brackets first: 3 + 4 = 7. Then 2 × 7 = 14.'
      },
      {
        question: 'What is (10 − 4) ÷ 2?',
        options: ['8', '6', '5', '3'],
        correct: 3,
        explanation: 'Brackets first: 10 − 4 = 6. Then 6 ÷ 2 = 3.'
      },
      {
        question: 'Which one equals 20?',
        options: ['2 + 3 × 4', '(2 + 3) × 4', '2 × 3 + 4', '2 + (3 × 4)'],
        correct: 1,
        explanation: '(2 + 3) × 4: brackets first, 2 + 3 = 5, then 5 × 4 = 20. The others give 14, 10 and 14.'
      },
      {
        question: 'Tick all the true statements.',
        multi: true,
        options: [
          'Brackets are worked out before everything else',
          'In 3 × (4 + 1), we start with 3 × 4',
          'Brackets can change the answer',
          '3 + (2 × 5) = 13'
        ],
        answers: [0, 2, 3],
        correct: -1,
        explanation: 'In 3 × (4 + 1) we start with the brackets: 4 + 1 = 5. In 3 + (2 × 5), brackets first: 2 × 5 = 10, then 3 + 10 = 13.'
      }
    ]
  },

  {
    title: 'BODMAS rule',
    name: 'Orders',
    definition: 'An <strong class="ex-hl">order</strong> is a power like 3² or a root like √9. Orders are worked out after the brackets and before everything else, because O comes second.',
    remember: [
      '3² means 3 × 3 = 9 (not 3 × 2). 2³ means 2 × 2 × 2 = 8.',
      '√16 = 4, because 4 × 4 = 16.',
      '<span class="hl-yes">4&nbsp;+&nbsp;3² = 4&nbsp;+&nbsp;9 = 13</span> (orders before addition)',
      'It is <strong>NOT</strong> <span class="hl-no">4&nbsp;+&nbsp;3² = 7² = 49</span>'
    ],
    questions: [
      {
        question: 'What is 5²?',
        options: ['10', '25', '7', '52'],
        correct: 1,
        explanation: '5² means 5 × 5 = 25, not 5 × 2 = 10.'
      },
      {
        question: 'What is 2³?',
        options: ['6', '9', '8', '5'],
        correct: 2,
        explanation: '2³ means 2 × 2 × 2 = 8.'
      },
      {
        question: 'What is √25?',
        options: ['5', '12.5', '625', '50'],
        correct: 0,
        explanation: 'A square root asks: which number multiplied by itself gives 25? 5 × 5 = 25.'
      },
      {
        question: 'In 4 + 3², what do we work out first, and why?',
        options: [
          '4 + 3, because we work from left to right',
          '3², because O comes before A',
          'Neither, we work out both at the same time',
          '4 + 3, because addition is easier'
        ],
        correct: 1,
        explanation: 'O comes before A, so 3² = 9 is worked out first. Then 4 + 9 = 13.'
      },
      {
        question: 'Tick all the true statements.',
        multi: true,
        options: [
          'O comes before M',
          '3² means 3 × 3',
          '2 + 3² = 25',
          'B comes before O'
        ],
        answers: [0, 1, 3],
        correct: -1,
        explanation: '2 + 3² = 2 + 9 = 11, not 25. (2 + 3)² would give 25. The other three are true.'
      }
    ]
  },

  {
    title: 'BODMAS rule',
    name: 'Multiplication and division',
    definition: 'Multiplication and division come <strong class="ex-hl">before</strong> addition and subtraction, because D and M come before A and S in BODMAS.',
    remember: [
      '<span class="hl-yes">2&nbsp;+&nbsp;3&nbsp;×&nbsp;4 = 2&nbsp;+&nbsp;12 = 14</span> (M comes before A)',
      '<span class="hl-yes">20&nbsp;−&nbsp;12&nbsp;÷&nbsp;3 = 20&nbsp;−&nbsp;4 = 16</span> (D comes before S)',
      'Follow the BODMAS order, not the order the numbers are written. It is <strong>NOT</strong> <span class="hl-no">2&nbsp;+&nbsp;3&nbsp;×&nbsp;4 = 20</span>'
    ],
    questions: [
      {
        question: 'What is 2 + 3 × 4?',
        options: ['20', '14', '24', '9'],
        correct: 1,
        explanation: 'M comes before A, so multiply first: 3 × 4 = 12. Then 2 + 12 = 14. Working from left to right gives 20, which is wrong.'
      },
      {
        question: 'Why do we work out 3 × 4 first in 2 + 3 × 4?',
        options: [
          'Because M comes before A in BODMAS',
          'Because 3 × 4 is on the right',
          'Because multiplying is harder',
          'Because we never add first'
        ],
        correct: 0,
        explanation: 'Whatever comes first in BODMAS is worked out first. M comes before A.'
      },
      {
        question: 'What is 18 − 12 ÷ 3?',
        options: ['2', '6', '14', '10'],
        correct: 2,
        explanation: 'D comes before S, so divide first: 12 ÷ 3 = 4. Then 18 − 4 = 14. Subtracting first gives 2, which is wrong.'
      },
      {
        question: 'What is 8 + 12 ÷ 4?',
        options: ['5', '20', '11', '3'],
        correct: 2,
        explanation: 'D comes before A, so divide first: 12 ÷ 4 = 3. Then 8 + 3 = 11. Adding first gives 5, which is wrong.'
      },
      {
        question: 'Tick all the true statements.',
        multi: true,
        options: [
          'In 3 + 4 × 2, we multiply first',
          'In 10 − 6 ÷ 2, we subtract first',
          '10 − 6 ÷ 2 = 7',
          'D and M come before A and S'
        ],
        answers: [0, 2, 3],
        correct: -1,
        explanation: 'D comes before S, so in 10 − 6 ÷ 2 we divide first: 6 ÷ 2 = 3, then 10 − 3 = 7. We do not subtract first.'
      }
    ]
  },

  {
    title: 'BODMAS rule',
    name: 'Using the whole rule',
    definition: 'Now we use <strong class="ex-hl">every step</strong> of BODMAS in order: brackets, then orders, then division and multiplication, then addition and subtraction.',
    remember: [
      '<strong>Step 1:</strong> work out the brackets.',
      '<strong>Step 2:</strong> work out the orders (powers and roots).',
      '<strong>Step 3:</strong> divide or multiply.',
      '<strong>Step 4:</strong> add or subtract.',
      'Write each step on its own line, so you can check every step.'
    ],
    questions: [
      {
        question: 'In 3 + (12 − 4) ÷ 2², what do we work out first?',
        options: ['3 + 12', '12 − 4', '2²', '8 ÷ 2'],
        correct: 1,
        explanation: 'B comes first, so we start with the brackets: 12 − 4 = 8.'
      },
      {
        question: 'What is 3 + (12 − 4) ÷ 2²?',
        options: ['7', '11', '5', '2'],
        correct: 2,
        explanation: 'Brackets: 12 − 4 = 8. Orders: 2² = 4. Division: 8 ÷ 4 = 2. Addition: 3 + 2 = 5.'
      },
      {
        question: 'What is 40 − 2 × (1 + 2)²?',
        options: ['18', '34', '342', '22'],
        correct: 3,
        explanation: 'Brackets: 1 + 2 = 3. Orders: 3² = 9. Multiplication: 2 × 9 = 18. Subtraction: 40 − 18 = 22.'
      },
      {
        question: 'Tick all the true statements about 5 × (2 + 1)².',
        multi: true,
        options: [
          'Brackets first: 2 + 1 = 3',
          'Then orders: 3² = 9',
          'Then multiplication: 5 × 9 = 45',
          'The answer is 225'
        ],
        answers: [0, 1, 2],
        correct: -1,
        explanation: 'We follow the order: brackets, orders, multiplication. 5 × 9 = 45. We only get 225 if we multiply 5 × 3 before squaring, which is the wrong order.'
      },
      {
        question: 'What is 10 + 2 × (7 − 4)?',
        options: ['36', '16', '24', '13'],
        correct: 1,
        explanation: 'Brackets: 7 − 4 = 3. Multiplication: 2 × 3 = 6. Addition: 10 + 6 = 16.'
      }
    ]
  },

  {
    title: 'BODMAS rule',
    name: 'Spot the mistake',
    definition: 'When you check your work, ask: <strong class="ex-hl">did I follow the BODMAS order?</strong> Many mistakes happen when we work from left to right instead of following the order.',
    remember: [
      'Check the order of your steps, not only your sums.',
      'Ask yourself: which letter comes first in this sum?'
    ],
    questions: [
      {
        question: 'A learner works out 4 + 3 × 2 and gets 14. What went wrong?',
        options: [
          'They multiplied first, but they should have added first',
          'They added first, but M comes before A, so they should multiply first (the answer is 10)',
          'They made a mistake in 3 × 2',
          'Nothing, 14 is correct'
        ],
        correct: 1,
        explanation: 'The learner added first: 4 + 3 = 7, then 7 × 2 = 14. M comes before A, so 3 × 2 = 6 first. Then 4 + 6 = 10.'
      },
      {
        question: 'A learner works out 6 + 4² and gets 100. What went wrong?',
        options: [
          'They worked out 4² before adding',
          'They should have subtracted',
          'They added 6 + 4 first, but O comes before A. 4² = 16 comes first, so the answer is 22',
          'Nothing, 100 is correct'
        ],
        correct: 2,
        explanation: 'Adding first gives 10² = 100. O comes before A, so 4² = 16, and then 6 + 16 = 22.'
      },
      {
        question: 'A learner works out 2 × (3 + 4) and gets 10. What went wrong?',
        options: [
          'They did 2 × 3 first, but brackets come first. 3 + 4 = 7, then 2 × 7 = 14',
          'They added instead of multiplying',
          'They should have squared first',
          'Nothing, 10 is correct'
        ],
        correct: 0,
        explanation: 'The learner did 2 × 3 = 6 and then added 4 to get 10. B comes first, so 3 + 4 = 7, and then 2 × 7 = 14.'
      },
      {
        question: 'A learner works out 20 − 10 ÷ 5 and gets 2. What went wrong?',
        options: [
          'They divided first',
          'They subtracted first, but D comes before S. 10 ÷ 5 = 2 comes first, so the answer is 18',
          'They should have added',
          'Nothing, 2 is correct'
        ],
        correct: 1,
        explanation: 'Subtracting first gives 10 ÷ 5 = 2. D comes before S, so 10 ÷ 5 = 2 first. Then 20 − 2 = 18.'
      },
      {
        question: 'Tick all the learners who are correct.',
        multi: true,
        options: [
          '3 + 4 × 2 = 11',
          '(3 + 4) × 2 = 14',
          '3 + 4² = 49',
          '10 − 2² = 6'
        ],
        answers: [0, 1, 3],
        correct: -1,
        explanation: '3 + 4² = 3 + 16 = 19, not 49. That learner added first. The other three follow BODMAS.'
      }
    ]
  }
];
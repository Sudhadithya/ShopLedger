const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const orderHistory = {
  orders: [
    { id: 1001, date: '28/12/2021' },
    { id: 1002, date: '30/01/2022' },
    { id: 1003, date: '15/03/2022' }
  ]
};

function customerLedger() {
  return {
    customers: [{
      id: 1,
      name: 'Test Customer',
      openingBalance: 1000,
      totalBilled: 1432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('orders use calendar dates and Khata accepts numeric strings only as numbers', () => {
  const db = customerLedger();
  const payment = ledger.recordSettlement(db, 1, '500');
  const invalidPayment = ledger.recordSettlement(db, 1, 'invalid');

  assert.deepEqual({
    history: orders.list(orderHistory).map(order => order.date),
    filtered: orders.list(orderHistory, {
      from: '2022-01-30',
      to: '2022-03-15'
    }).map(order => order.date),
    paymentAccepted: payment.ok,
    invalidPaymentAccepted: invalidPayment.ok,
    balance: db.customers[0].balance,
    settlementAmounts: db.settlements.map(settlement => settlement.amount)
  }, {
    history: ['15/03/2022', '30/01/2022', '28/12/2021'],
    filtered: ['15/03/2022', '30/01/2022'],
    paymentAccepted: true,
    invalidPaymentAccepted: false,
    balance: 732.01,
    settlementAmounts: [500]
  });
});

test('CURRENT BEHAVIOUR: default order history sorts newest first', () => {
  assert.deepEqual(orders.list(orderHistory).map(order => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: from filter excludes earlier dates and includes its boundary', () => {
  const result = orders.list(orderHistory, { from: '2022-01-30' });
  assert.deepEqual(result.map(order => order.date), ['15/03/2022', '30/01/2022']);
  const crossMonth = orders.list(orderHistory, { from: '2022-01-15' });
  assert.deepEqual(crossMonth.map(order => order.date), [
    '15/03/2022', '30/01/2022'
  ]);
});

test('CURRENT BEHAVIOUR: to filter excludes dates after the cutoff', () => {
  const result = orders.list(orderHistory, { to: '2022-02-16' });
  assert.deepEqual(result.map(order => order.date), ['30/01/2022', '28/12/2021']);
});

test('CURRENT BEHAVIOUR: combined bounds include both endpoints', () => {
  assert.deepEqual(orders.list(orderHistory, {
    from: '2022-01-30',
    to: '2022-03-15'
  }).map(order => order.date), ['15/03/2022', '30/01/2022']);
});

test('CURRENT BEHAVIOUR: normalizeDateKey trims and converts date picker values', () => {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: normalizeDateKey rewrites impossible dates', () => {
  assert.equal(dates.normalizeDateKey('2022-02-31'), '31/02/2022');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces the balance by 500', () => {
  const db = customerLedger();
  const result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(result.settlement.id, 501);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement increases the numeric settled total', () => {
  const db = customerLedger();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', () => {
  for (const amount of [0, -500]) {
    const db = customerLedger();
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, customerLedger());
  }
});

test('CURRENT BEHAVIOUR: invalid settlement amounts leave the ledger untouched', () => {
  for (const amount of ['invalid', '', '  ', 'Infinity', Infinity, NaN, true, [500], {}]) {
    const db = customerLedger();
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, customerLedger());
  }
  const db = customerLedger();
  assert.deepEqual(ledger.recordSettlement(db, 1, Number.MAX_VALUE), {
    ok: false,
    error: 'Settlement would produce an invalid balance'
  });
  assert.deepEqual(db, customerLedger());
});

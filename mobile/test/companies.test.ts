import assert from 'node:assert/strict';
import { test } from 'node:test';
import { companies, getCompanyByName, offers, offersByCompany } from '../src/data/offers';

test('cada oferta apunta a una empresa registrada', () => {
  for (const offer of offers) {
    assert.ok(
      companies.some((company) => company.id === offer.companyId),
      `La oferta ${offer.id} apunta a ${offer.companyId}`,
    );
  }
});

test('la ficha trae solo las ofertas de esa empresa', () => {
  const result = offersByCompany('nexora');
  assert.ok(result.length > 0);
  assert.ok(result.every((offer) => offer.companyId === 'nexora'));
});

test('una empresa desconocida no tiene ofertas', () => {
  assert.deepEqual(offersByCompany('no-existe'), []);
});

test('cada empresa tiene al menos una oferta publicada', () => {
  for (const company of companies) {
    assert.ok(offersByCompany(company.id).length > 0, company.id);
  }
});

test('todas las empresas tienen la ficha completa', () => {
  const fields = ['name', 'sector', 'city', 'employees', 'website', 'about', 'initials'] as const;
  for (const company of companies) {
    for (const field of fields) {
      assert.ok(company[field].trim().length > 0, `${company.id}.${field}`);
    }
  }
});

test('encuentra la empresa por el nombre guardado en la cuenta', () => {
  assert.equal(getCompanyByName('  nexora labs ')?.id, 'nexora');
  assert.equal(getCompanyByName('DataMinds')?.id, 'dataminds');
});

test('un nombre parecido o vacio no adivina la empresa', () => {
  assert.equal(getCompanyByName('Nexora'), undefined);
  assert.equal(getCompanyByName(''), undefined);
  assert.equal(getCompanyByName(undefined), undefined);
});

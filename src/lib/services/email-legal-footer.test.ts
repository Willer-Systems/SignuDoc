import assert from "node:assert/strict";
import { test } from "node:test";

import { HOSTED_BRANDING, type Branding } from "../branding.ts";
import { messages } from "../i18n/index.ts";

const copy = messages.extracted.libServicesEmailLegalFooter;
import { withUserEmailLegalFooter } from "./email-legal-footer.ts";

const env = { APP_URL: "https://sign.acme.com" };
const body = { htmlBody: "<p>Hello</p>", textBody: "Hello" };

const neutral: Branding = {
  brandColor: null,
  contactUrl: null,
  hosted: false,
  logoUrl: null,
  organizationName: "Acme Corp",
  privacyUrl: null,
  productName: "Acme Corp",
  signupAvailable: true,
  supportAddress: null,
  termsUrl: null,
};

test("the hosted service links to its own terms, privacy and contact pages", () => {
  const result = withUserEmailLegalFooter(body, HOSTED_BRANDING, env);

  assert.equal(
    result.textBody,
    [
      "Hello",
      "",
      `${copy.termsOfService}:`,
      "https://sign.acme.com/terms",
      "",
      `${copy.privacyPolicy}:`,
      "https://sign.acme.com/privacy",
      "",
      `${copy.contact}:`,
      "https://sign.acme.com/contact",
    ].join("\n"),
  );
  assert.ok(result.htmlBody.includes(
    `<a href="https://sign.acme.com/terms">${copy.termsOfService}</a>`,
  ));
  assert.doesNotMatch(result.textBody, /e-SignDoc PRO/);
});

test("a neutral install with nothing else set links its signer privacy notice and says who sent the message", () => {
  const result = withUserEmailLegalFooter(body, neutral, env);

  assert.equal(
    result.textBody,
    [
      "Hello",
      "",
      `${copy.privacyNotice}:`,
      "https://sign.acme.com/signer-privacy",
      "",
      `${copy.sentByPrefix}Acme Corp${copy.usingProduct}e-SignDoc PRO.`,
      "https://sign.acme.com/e-signdoc-pro",
    ].join("\n"),
  );
});

test("a neutral install links to the organization's own pages and support address", () => {
  const result = withUserEmailLegalFooter(
    body,
    {
      ...neutral,
      privacyUrl: "https://acme.com/privacy",
      supportAddress: "help@acme.com",
      termsUrl: "https://acme.com/terms",
    },
    env,
  );

  assert.equal(
    result.textBody,
    [
      "Hello",
      "",
      `${copy.termsOfService}:`,
      "https://acme.com/terms",
      "",
      `${copy.privacyPolicy}:`,
      "https://acme.com/privacy",
      "",
      `${copy.supportPrefix}help@acme.com.`,
      "",
      `${copy.sentByPrefix}Acme Corp${copy.usingProduct}e-SignDoc PRO.`,
      "https://sign.acme.com/e-signdoc-pro",
    ].join("\n"),
  );
  assert.match(
    result.htmlBody,
    /<a href="mailto:help@acme\.com">help@acme\.com<\/a>/,
  );
});

test("an install that has not been named yet does not invent a name", () => {
  const result = withUserEmailLegalFooter(
    body,
    { ...neutral, organizationName: null, productName: "SignuDoc" },
    env,
  );

  assert.ok(result.textBody.endsWith(
    `\n\n${copy.sentUsing}e-SignDoc PRO.\nhttps://sign.acme.com/e-signdoc-pro`,
  ));
  assert.doesNotMatch(result.textBody, /Acme/);
});

test("the organization's name and links are escaped in the HTML part", () => {
  const result = withUserEmailLegalFooter(
    body,
    {
      ...neutral,
      organizationName: "Harbour & <Finch>",
      termsUrl: 'https://acme.com/terms?a=1&b="2"',
    },
    env,
  );

  assert.ok(result.htmlBody.includes(
    `${copy.sentByPrefix}Harbour &amp; &lt;Finch&gt;${copy.usingProduct}`,
  ));
  assert.doesNotMatch(result.htmlBody, /<Finch>/);
  assert.doesNotMatch(result.htmlBody, /b="2"/);
  // The plain-text part is not HTML and carries the name as it is.
  assert.ok(result.textBody.includes(
    `${copy.sentByPrefix}Harbour & <Finch>${copy.usingProduct}e-SignDoc PRO.`,
  ));
});

test("a neutral install with no links does not need to know its own URL", () => {
  assert.doesNotThrow(() => withUserEmailLegalFooter(body, neutral, {}));
});

test("an install with a logo puts it at the top of the HTML part only", () => {
  const result = withUserEmailLegalFooter(
    body,
    {
      ...neutral,
      logoUrl: "/api/brand/logo?v=0123456789abcdef",
      productName: 'Acme "Signing" & Co',
    },
    env,
  );

  assert.ok(
    result.htmlBody.startsWith(
      '<p style="margin:0 0 24px;"><img src="https://sign.acme.com/api/brand/logo?v=0123456789abcdef" alt="Acme &quot;Signing&quot; &amp; Co"',
    ),
  );
  assert.ok(result.htmlBody.includes("<p>Hello</p>"));
  assert.doesNotMatch(result.textBody, /logo/);
});

test("without the site's address there is nowhere to fetch a logo from", () => {
  const result = withUserEmailLegalFooter(
    body,
    { ...neutral, logoUrl: "/api/brand/logo?v=0123456789abcdef" },
    {},
  );

  assert.doesNotMatch(result.htmlBody, /<img/);
});


test("the product name is bold and links to the local e-SignDoc PRO page", () => {
  const result = withUserEmailLegalFooter(body, neutral, env);

  assert.ok(result.htmlBody.includes(
    '<a href="https://sign.acme.com/e-signdoc-pro"><strong>e-SignDoc PRO</strong></a>',
  ));
  assert.ok(result.textBody.includes(
    "https://sign.acme.com/e-signdoc-pro",
  ));
});

test("without APP_URL the product name remains visible without a link", () => {
  const result = withUserEmailLegalFooter(body, neutral, {});

  assert.ok(result.htmlBody.includes("<strong>e-SignDoc PRO</strong>"));
  assert.doesNotMatch(result.htmlBody, /href=/);
});

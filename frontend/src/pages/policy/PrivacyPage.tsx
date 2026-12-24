import { LegalPageLayout } from "./components/legal-page-layout";
import { getPrivacyPolicySections } from "@/components/policy/privacy-policy-sections";
import { APP } from "@/lib/config/repo";

export default function PrivacyPolicyPage() {
  const appName = APP.NAME;
  const sections = getPrivacyPolicySections(appName);

  return (
    <LegalPageLayout
      type="privacy"
      title="Privacy Policy"
      subtitle={`Our comprehensive commitment to your privacy, cryptographic security, and the transparent handling of your personal data across ${appName}.`}
      badge="Data Protection & Privacy"
      lastUpdated="October 26, 2026"
      effectiveDate="October 26, 2026"
      sections={sections}
    />
  );
}

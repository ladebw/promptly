"use client";

import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Clock,
  Cpu,
  FileText,
  Globe,
  Info,
  LayoutTemplate,
  ListChecks,
  MessageSquare,
  Package,
  Palette,
  ShieldCheck,
  Smartphone,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { ReviewRow } from "@/components/ReviewRow";
import { StepHeader } from "@/components/StepHeader";
import {
  aspectRatioLabel,
  languageLabel,
  platformLabel,
  styleLabel,
  toneLabel,
} from "@/lib/wizard/options";
import { reviewValueFor } from "@/lib/wizard/review";
import { isOptionField, type WizardField } from "@/lib/wizard/types";
import { useWizard } from "./WizardProvider";
import { WizardNav } from "./WizardNav";

type IconType = React.ComponentType<{ className?: string; strokeWidth?: number }>;

const ICON_CLASS = "h-[13px] w-[13px]";

/**
 * Picks a sensible icon from what the question is about rather than from a
 * fixed list of ids — the questions are generated, so their ids are not known
 * ahead of time.
 */
function iconForField(field: WizardField): IconType {
  const haystack = `${field.id} ${field.label}`.toLowerCase();

  if (/audience|reader|viewer|customer|who|for whom|learner/.test(haystack)) return Users;
  if (/cta|call to action|next step|end with|action/.test(haystack)) return Zap;
  if (/goal|objective|achieve|aim|outcome|purpose|decision|takeaway/.test(haystack)) return Target;
  if (/tone|style|mood|feel|voice/.test(haystack)) return Palette;
  if (/platform|channel|where|publish|post|screen/.test(haystack)) return Smartphone;
  if (/duration|length|how long|words|slides|minutes|seconds/.test(haystack)) return Clock;
  if (/benefit|feature|include|highlight|must|require|detail/.test(haystack)) return BadgeCheck;
  if (/constraint|rule|limit|avoid|restrict/.test(haystack)) return ShieldCheck;
  if (/stack|framework|language|tool|library|tech/.test(haystack)) return Cpu;
  if (/format|structure|deliverable|output|present/.test(haystack)) return LayoutTemplate;
  if (/recipient|sender|from|reply/.test(haystack)) return MessageSquare;
  if (/product|offer|subject|topic|about|what|concept|dataset/.test(haystack)) return Package;

  switch (field.kind) {
    case "boolean":
      return BadgeCheck;
    case "radio":
    case "select":
    case "cards":
    case "multiselect":
      return ListChecks;
    case "textarea":
      return FileText;
    default:
      return isOptionField(field) ? ListChecks : Info;
  }
}

export function ReviewStep() {
  const router = useRouter();
  const { data, fields } = useWizard();

  const rows = [
    {
      key: "idea",
      icon: <Target className={ICON_CLASS} strokeWidth={2} />,
      label: "Goal",
      value: data.idea,
      onEdit: () => router.push("/create/goal"),
    },
    ...fields.map((field) => {
      const Icon = iconForField(field);
      return {
        key: field.id,
        icon: <Icon className={ICON_CLASS} strokeWidth={2} />,
        label: field.label,
        value: reviewValueFor(field, data.answers),
        onEdit: () => router.push("/create/details"),
      };
    }),
    {
      key: "style",
      icon: <Palette className={ICON_CLASS} strokeWidth={2} />,
      label: "Style",
      value: styleLabel(data.style),
      onEdit: () => router.push("/create/style"),
    },
    {
      key: "platform",
      icon: <Smartphone className={ICON_CLASS} strokeWidth={2} />,
      label: "Platform",
      value: `${platformLabel(data.platform) || "—"} (${aspectRatioLabel(
        data.aspectRatio,
      )})`,
      onEdit: () => router.push("/create/style"),
    },
    {
      key: "tone",
      icon: <MessageSquare className={ICON_CLASS} strokeWidth={2} />,
      label: "Tone",
      value: toneLabel(data.tone),
      onEdit: () => router.push("/create/style"),
    },
    {
      key: "language",
      icon: <Globe className={ICON_CLASS} strokeWidth={2} />,
      label: "Language",
      value: languageLabel(data.language),
      onEdit: () => router.push("/create/style"),
    },
  ];

  return (
    <>
      <StepHeader
        title="Review your information"
        subtitle="Make sure everything looks good. You can go back and edit anything."
      />

      <div className="mt-6 animate-rise overflow-hidden rounded-[20px] border border-line bg-surface-solid shadow-soft sm:mt-7">
        <div className="divide-y divide-line">
          {rows.map((row) => (
            <ReviewRow
              key={row.key}
              icon={row.icon}
              label={row.label}
              value={row.value}
              onEdit={row.onEdit}
            />
          ))}
        </div>
      </div>

      <WizardNav
        backHref="/create/style"
        nextLabel="Generate prompt"
        onNext={() => router.push("/create/generate")}
      />
    </>
  );
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { requestQuestionPlan } from "@/lib/ai/client";
import type { QuestionPlan } from "@/lib/ai/types";
import { exampleToState, type ExampleIdea } from "@/lib/wizard/examples";
import {
  applyPlan,
  createDemoState,
  createEmptyState,
  parseStoredState,
  persistState,
  WIZARD_STORAGE_KEY,
  type WizardData,
} from "@/lib/wizard/state";
import {
  toWizardFields,
  type AnswerValue,
  type WizardField,
} from "@/lib/wizard/types";

export interface PlanOutcome {
  questions: number;
  source: QuestionPlan["source"];
}

interface WizardContextValue {
  data: WizardData;
  /** False until localStorage has been read, so the first paint is deterministic. */
  hydrated: boolean;
  /** The questions to render, adapted for the form controls. */
  fields: WizardField[];
  /** True while the planner is working. */
  planning: boolean;
  /**
   * Asks the planner for the questions still missing from `idea`.
   * Safe to call from every step: it reuses the current plan when the idea has
   * not changed, and de-duplicates concurrent calls.
   */
  ensureQuestions: (input: { idea: string }) => Promise<PlanOutcome>;
  setIdea: (idea: string) => void;
  setAnswer: (id: string, value: AnswerValue) => void;
  patch: (partial: Partial<WizardData>) => void;
  applyExample: (example: ExampleIdea) => void;
  resetTo: (mode: "demo" | "empty") => void;
}

const WizardContext = createContext<WizardContextValue | null>(null);

export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<WizardData>(createDemoState);
  const [hydrated, setHydrated] = useState(false);
  const [planning, setPlanning] = useState(false);

  const dataRef = useRef(data);
  const inFlight = useRef<{ idea: string; promise: Promise<PlanOutcome> } | null>(
    null,
  );

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Restore any previous session. Runs once, after the first paint, so the
  // server-rendered markup and the first client render always agree.
  useEffect(() => {
    const stored = parseStoredState(
      window.localStorage.getItem(WIZARD_STORAGE_KEY),
    );
    if (stored) {
      dataRef.current = stored;
      setData(stored);
    }
    setHydrated(true);
  }, []);

  /**
   * Every mutation writes through immediately, so progress survives a refresh
   * and stays correct even if a navigation happens in the same tick.
   */
  const commit = useCallback(
    (updater: (current: WizardData) => WizardData) => {
      setData((current) => {
        const next = updater(current);
        dataRef.current = next;
        persistState(next);
        return next;
      });
    },
    [],
  );

  const patch = useCallback(
    (partial: Partial<WizardData>) => {
      commit((current) => ({ ...current, ...partial }));
    },
    [commit],
  );

  /**
   * Editing the idea invalidates the current plan, which is what makes the
   * details step re-plan instead of showing stale questions.
   */
  const setIdea = useCallback(
    (idea: string) => {
      commit((current) => ({ ...current, idea }));
    },
    [commit],
  );

  const setAnswer = useCallback(
    (id: string, value: AnswerValue) => {
      commit((current) => ({
        ...current,
        answers: { ...current.answers, [id]: value },
      }));
    },
    [commit],
  );

  const applyExample = useCallback(
    (example: ExampleIdea) => {
      commit((current) => exampleToState(example, current));
    },
    [commit],
  );

  const resetTo = useCallback((mode: "demo" | "empty") => {
    const next = mode === "demo" ? createDemoState() : createEmptyState();
    dataRef.current = next;
    persistState(next);
    setData(next);
  }, []);

  const ensureQuestions = useCallback(
    async ({ idea }: { idea: string }): Promise<PlanOutcome> => {
      const trimmed = idea.trim();
      const current = dataRef.current;

      if (!trimmed) return { questions: 0, source: "fallback" };

      // Already planned for exactly this idea — including "nothing missing".
      if (current.hasPlan && current.plannedForIdea === trimmed) {
        return {
          questions: current.questions.length,
          source: current.planSource ?? "fallback",
        };
      }

      // A request for the same idea is already on the wire.
      if (inFlight.current?.idea === trimmed) {
        return inFlight.current.promise;
      }

      setPlanning(true);

      const promise = (async (): Promise<PlanOutcome> => {
        const plan = await requestQuestionPlan({
          idea: trimmed,
          language: current.language,
        });
        commit((state) =>
          applyPlan(state, plan, trimmed),
        );
        return { questions: plan.questions.length, source: plan.source };
      })();

      inFlight.current = { idea: trimmed, promise };

      try {
        return await promise;
      } finally {
        if (inFlight.current?.promise === promise) inFlight.current = null;
        setPlanning(false);
      }
    },
    [commit],
  );

  const fields = useMemo(() => toWizardFields(data.questions), [data.questions]);

  const value = useMemo<WizardContextValue>(
    () => ({
      data,
      hydrated,
      fields,
      planning,
      ensureQuestions,
      setIdea,
      setAnswer,
      patch,
      applyExample,
      resetTo,
    }),
    [
      data,
      hydrated,
      fields,
      planning,
      ensureQuestions,
      setIdea,
      setAnswer,
      patch,
      applyExample,
      resetTo,
    ],
  );

  return (
    <WizardContext.Provider value={value}>{children}</WizardContext.Provider>
  );
}

export function useWizard(): WizardContextValue {
  const context = useContext(WizardContext);
  if (!context) {
    throw new Error("useWizard must be used inside <WizardProvider>");
  }
  return context;
}

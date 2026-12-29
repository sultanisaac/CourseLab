import { nanoid } from "nanoid";
import type { PlacementSubmission, SubmitPlacementInput } from "@/lib/schemas/booking";
import { type ActionResult, getLocalizedText } from "@/lib/schemas/common";
import { createPlacementSubmission, getPlacementQuiz } from "../repositories/placement";

export interface PlacementResultData {
  submission: PlacementSubmission;
  levelSummary: string;
}

export async function evaluatePlacementQuiz(
  input: SubmitPlacementInput,
): Promise<ActionResult<PlacementResultData>> {
  const quiz = await getPlacementQuiz(input.languageSlug);
  if (!quiz) {
    return {
      ok: false,
      error: {
        code: "QUIZ_NOT_FOUND",
        message:
          input.locale === "en"
            ? "Placement quiz not found for this language."
            : "Tes penempatan untuk bahasa ini tidak ditemukan.",
      },
    };
  }

  let score = 0;
  let maxScore = 0;
  let correctCount = 0;

  for (const question of quiz.questions) {
    maxScore += question.weight;
    const chosen = input.answers[question.id];
    if (chosen === question.correctIndex) {
      score += question.weight;
      correctCount += 1;
    }
  }

  const matchedBand =
    quiz.levelBands.find((band) => score >= band.minScore && score <= band.maxScore) ??
    quiz.levelBands[quiz.levelBands.length - 1];

  const suggestedLevel = matchedBand?.level ?? "Level 1";
  const levelSummary = matchedBand ? getLocalizedText(matchedBand.summary, input.locale) : "";

  const submission = await createPlacementSubmission({
    id: `plc-${nanoid(10)}`,
    languageSlug: quiz.languageSlug,
    score,
    maxScore,
    correctCount,
    totalQuestions: quiz.questions.length,
    suggestedLevel,
    leadName: input.leadName,
    leadEmail: input.leadEmail,
    leadPhone: input.leadPhone,
    locale: input.locale,
    createdAt: Date.now(),
  });

  return {
    ok: true,
    data: {
      submission,
      levelSummary,
    },
  };
}

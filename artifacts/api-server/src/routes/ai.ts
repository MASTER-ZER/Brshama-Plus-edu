import { Router } from "express";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { callGemini, streamGemini } from "../lib/gemini.js";

const router = Router();

const TUTOR_SYSTEM = `أنت مساعد تعليمي ذكي متخصص في مساعدة طلاب الثانوية العامة المصريين.
تجيب باللغة العربية بأسلوب واضح ومشجع يناسب جيل Z.
تشرح المفاهيم بأمثلة عملية وبساطة.
لا تخترع معلومات، وإذا لم تعرف الإجابة قل ذلك بصدق.`;

const EXAM_SYSTEM = `أنت متخصص في إنشاء أسئلة امتحانات لطلاب الثانوية العامة المصريين.
أنشئ أسئلة متنوعة (اختيار من متعدد، صح وخطأ، أسئلة مقالية) حسب المطلوب.
الأسئلة باللغة العربية، واضحة وتغطي المنهج الدراسي.
أعد النتيجة بصيغة JSON فقط، بدون أي نص إضافي.`;

router.post("/chat", authenticate, async (req: AuthRequest, res) => {
  const { message, history } = req.body;
  if (!message?.trim()) {
    return res.status(400).json({ error: "الرسالة مطلوبة" });
  }

  const historyText = Array.isArray(history) && history.length > 0
    ? `سياق المحادثة السابقة:\n${history.map((h: any) => `${h.role === "user" ? "الطالب" : "المساعد"}: ${h.content}`).join("\n")}\n\n`
    : "";

  const prompt = `${historyText}الطالب يسأل: ${message.trim()}`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    await streamGemini(
      { prompt, systemInstruction: TUTOR_SYSTEM, temperature: 0.8 },
      (chunk) => {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      }
    );
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ error: "حدث خطأ، حاول مرة أخرى" })}\n\n`);
    res.end();
  }
});

router.post("/generate-exam", authenticate, async (req: AuthRequest, res) => {
  const { subject, grade, topic, questionCount = 5, types = ["mcq"] } = req.body;

  if (!subject || !grade) {
    return res.status(400).json({ error: "المادة والصف مطلوبان" });
  }

  const typeLabels: Record<string, string> = {
    mcq: "اختيار من متعدد (4 خيارات مع تحديد الإجابة الصحيحة)",
    truefalse: "صح وخطأ",
    essay: "أسئلة مقالية قصيرة",
  };

  const requestedTypes = (types as string[])
    .filter((t) => typeLabels[t])
    .map((t) => typeLabels[t])
    .join("، ");

  const prompt = `أنشئ امتحاناً لمادة "${subject}" للصف "${grade}"${topic ? ` في موضوع "${topic}"` : ""}.
عدد الأسئلة: ${questionCount}
أنواع الأسئلة: ${requestedTypes || typeLabels["mcq"]}

أعد الناتج بصيغة JSON بالشكل التالي فقط:
{
  "title": "عنوان الامتحان",
  "subject": "${subject}",
  "grade": "${grade}",
  "questions": [
    {
      "id": 1,
      "type": "mcq",
      "text": "نص السؤال",
      "options": ["أ", "ب", "ج", "د"],
      "correctIndex": 0,
      "explanation": "شرح الإجابة"
    }
  ]
}`;

  try {
    const { text } = await callGemini({
      prompt,
      systemInstruction: EXAM_SYSTEM,
      temperature: 0.6,
      maxOutputTokens: 3000,
    });

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(422).json({ error: "تعذّر تحليل الامتحان المُنشأ" });
    }

    const exam = JSON.parse(jsonMatch[0]);
    return res.json(exam);
  } catch (err: any) {
    console.error("[AI] generate-exam error:", err?.message);
    return res.status(500).json({ error: "فشل في إنشاء الامتحان، حاول مرة أخرى" });
  }
});

router.post("/explain", authenticate, async (req: AuthRequest, res) => {
  const { text: inputText, context } = req.body;
  if (!inputText?.trim()) {
    return res.status(400).json({ error: "النص مطلوب" });
  }

  const prompt = `اشرح لي هذا${context ? ` في سياق "${context}"` : ""}:\n"${inputText.trim()}"

اشرحه بطريقة بسيطة وسهلة لطالب ثانوية عامة مصري. استخدم أمثلة إن أمكن.`;

  try {
    const { text } = await callGemini({
      prompt,
      systemInstruction: TUTOR_SYSTEM,
      temperature: 0.7,
    });
    return res.json({ explanation: text });
  } catch (err: any) {
    return res.status(500).json({ error: "فشل في الشرح، حاول مرة أخرى" });
  }
});

export default router;

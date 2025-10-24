const express = require('express');
const OpenAI = require('openai');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const router = express.Router();

// Initialize OpenAI (allow using GEMINI_API_KEY as an alternative)
const aiApiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
let openai = null;
if (aiApiKey) {
  openai = new OpenAI({ apiKey: aiApiKey });
} else {
  console.warn('⚠️  AI client not configured. Set GEMINI_API_KEY or OPENAI_API_KEY to enable AI endpoints.');
}

// Middleware to ensure AI is configured before handling requests that call the model
function ensureAIConfigured(req, res, next) {
  if (!openai) {
    return res.status(503).json({
      success: false,
      message: 'AI not configured. Set GEMINI_API_KEY or OPENAI_API_KEY in environment.'
    });
  }
  next();
}

// Verify code submission
router.post('/verify/code', [
  auth,
  ensureAIConfigured,
  body('code').trim().isLength({ min: 10 }).withMessage('Code must be at least 10 characters'),
  body('requirements').trim().isLength({ min: 10 }).withMessage('Requirements must be at least 10 characters'),
  body('language').optional().trim().isLength({ min: 1 }).withMessage('Language is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { code, requirements, language = 'javascript' } = req.body;

    const prompt = `
You are an expert code reviewer. Please analyze the following code submission and provide a detailed assessment.

Requirements: ${requirements}
Language: ${language}

Code:
\`\`\`${language}
${code}
\`\`\`

Please provide:
1. A score from 0-100 based on:
   - Code quality and readability
   - Adherence to requirements
   - Best practices and patterns
   - Error handling
   - Performance considerations
   - Security considerations

2. Detailed feedback including:
   - What the code does well
   - Areas for improvement
   - Specific suggestions
   - Security concerns (if any)
   - Performance issues (if any)

3. A recommendation (approve/reject/needs_revision)

Format your response as JSON with the following structure:
{
  "score": <number>,
  "recommendation": "<approve|reject|needs_revision>",
  "feedback": {
    "strengths": ["<strength1>", "<strength2>"],
    "improvements": ["<improvement1>", "<improvement2>"],
    "security": ["<security_concern1>", "<security_concern2>"],
    "performance": ["<performance_issue1>", "<performance_issue2>"],
    "overall": "<overall_feedback>"
  }
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert code reviewer with extensive experience in software development, security, and performance optimization."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    });

    const response = completion.choices[0].message.content;
    
    // Try to parse JSON response
    let result;
    try {
      result = JSON.parse(response);
    } catch (parseError) {
      // If JSON parsing fails, create a structured response
      result = {
        score: 75,
        recommendation: "needs_revision",
        feedback: {
          strengths: ["Code appears to be functional"],
          improvements: ["Could not parse detailed feedback"],
          security: [],
          performance: [],
          overall: response
        }
      };
    }

    res.json({
      success: true,
      result: {
        score: result.score,
        recommendation: result.recommendation,
        feedback: result.feedback,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('AI verification error:', error);
    res.status(500).json({ 
      message: 'AI verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Verify design submission
router.post('/verify/design', [
  auth,
  ensureAIConfigured,
  body('imageUrl').isURL().withMessage('Invalid image URL'),
  body('requirements').trim().isLength({ min: 10 }).withMessage('Requirements must be at least 10 characters'),
  body('designType').optional().isIn(['ui', 'ux', 'logo', 'banner', 'illustration', 'other']).withMessage('Invalid design type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { imageUrl, requirements, designType = 'ui' } = req.body;

    const prompt = `
You are an expert design reviewer. Please analyze the following design submission and provide a detailed assessment.

Requirements: ${requirements}
Design Type: ${designType}
Image URL: ${imageUrl}

Please provide:
1. A score from 0-100 based on:
   - Visual appeal and aesthetics
   - Adherence to requirements
   - Design principles (balance, contrast, hierarchy, etc.)
   - Usability and user experience
   - Technical quality (resolution, format, etc.)
   - Brand consistency (if applicable)

2. Detailed feedback including:
   - What the design does well
   - Areas for improvement
   - Specific suggestions
   - Technical issues (if any)
   - Usability concerns (if any)

3. A recommendation (approve/reject/needs_revision)

Format your response as JSON with the following structure:
{
  "score": <number>,
  "recommendation": "<approve|reject|needs_revision>",
  "feedback": {
    "strengths": ["<strength1>", "<strength2>"],
    "improvements": ["<improvement1>", "<improvement2>"],
    "technical": ["<technical_issue1>", "<technical_issue2>"],
    "usability": ["<usability_concern1>", "<usability_concern2>"],
    "overall": "<overall_feedback>"
  }
}

Note: Since I cannot directly view the image, please provide general design assessment criteria and ask the user to describe the design elements.
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert design reviewer with extensive experience in UI/UX design, visual communication, and design principles."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    });

    const response = completion.choices[0].message.content;
    
    // Try to parse JSON response
    let result;
    try {
      result = JSON.parse(response);
    } catch (parseError) {
      result = {
        score: 75,
        recommendation: "needs_revision",
        feedback: {
          strengths: ["Design appears to be submitted"],
          improvements: ["Could not parse detailed feedback"],
          technical: [],
          usability: [],
          overall: response
        }
      };
    }

    res.json({
      success: true,
      result: {
        score: result.score,
        recommendation: result.recommendation,
        feedback: result.feedback,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('AI design verification error:', error);
    res.status(500).json({ 
      message: 'AI design verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Verify content/writing submission
router.post('/verify/content', [
  auth,
  ensureAIConfigured,
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('requirements').trim().isLength({ min: 10 }).withMessage('Requirements must be at least 10 characters'),
  body('contentType').optional().isIn(['article', 'blog', 'copy', 'technical', 'creative', 'other']).withMessage('Invalid content type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content, requirements, contentType = 'article' } = req.body;

    const prompt = `
You are an expert content reviewer. Please analyze the following content submission and provide a detailed assessment.

Requirements: ${requirements}
Content Type: ${contentType}

Content:
${content}

Please provide:
1. A score from 0-100 based on:
   - Content quality and clarity
   - Adherence to requirements
   - Grammar and spelling
   - Structure and organization
   - Engagement and readability
   - Originality and creativity

2. Detailed feedback including:
   - What the content does well
   - Areas for improvement
   - Specific suggestions
   - Grammar/spelling issues (if any)
   - Structure concerns (if any)

3. A recommendation (approve/reject/needs_revision)

Format your response as JSON with the following structure:
{
  "score": <number>,
  "recommendation": "<approve|reject|needs_revision>",
  "feedback": {
    "strengths": ["<strength1>", "<strength2>"],
    "improvements": ["<improvement1>", "<improvement2>"],
    "grammar": ["<grammar_issue1>", "<grammar_issue2>"],
    "structure": ["<structure_issue1>", "<structure_issue2>"],
    "overall": "<overall_feedback>"
  }
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert content reviewer with extensive experience in writing, editing, and content strategy."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    });

    const response = completion.choices[0].message.content;
    
    // Try to parse JSON response
    let result;
    try {
      result = JSON.parse(response);
    } catch (parseError) {
      result = {
        score: 75,
        recommendation: "needs_revision",
        feedback: {
          strengths: ["Content appears to be submitted"],
          improvements: ["Could not parse detailed feedback"],
          grammar: [],
          structure: [],
          overall: response
        }
      };
    }

    res.json({
      success: true,
      result: {
        score: result.score,
        recommendation: result.recommendation,
        feedback: result.feedback,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('AI content verification error:', error);
    res.status(500).json({ 
      message: 'AI content verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// General verification endpoint
router.post('/verify', [
  auth,
  // general verify may call AI depending on submissionType; ensure configured to be safe
  ensureAIConfigured,
  body('taskId').isMongoId().withMessage('Invalid task ID'),
  body('submissionType').isIn(['code', 'design', 'content']).withMessage('Invalid submission type'),
  body('submissionData').isObject().withMessage('Submission data must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { taskId, submissionType, submissionData } = req.body;
    
    // Get task details
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!task.aiVerification.required) {
      return res.status(400).json({ message: 'AI verification not required for this task' });
    }

    let verificationResult;

    // Route to appropriate verification function
    switch (submissionType) {
      case 'code':
        verificationResult = await verifyCodeSubmission(submissionData, task);
        break;
      case 'design':
        verificationResult = await verifyDesignSubmission(submissionData, task);
        break;
      case 'content':
        verificationResult = await verifyContentSubmission(submissionData, task);
        break;
      default:
        return res.status(400).json({ message: 'Invalid submission type' });
    }

    // Update task with AI verification results
    task.aiVerification.score = verificationResult.score;
    task.aiVerification.feedback = verificationResult.feedback;
    task.aiVerification.verifiedAt = new Date();
    
    // Auto-approve if score is above threshold (e.g., 80)
    if (verificationResult.score >= 80) {
      task.status = 'verified';
    } else {
      task.status = 'disputed';
      task.dispute = {
        isDisputed: true,
        reason: `AI verification failed (Score: ${verificationResult.score}/100)`,
        raisedBy: task.employer,
        raisedAt: new Date()
      };
    }

    await task.save();

    // Emit real-time notification
    const io = req.app.get('io');
    io.to(task.freelancer.toString()).emit('ai_verification_complete', {
      taskId: task._id,
      score: verificationResult.score,
      approved: verificationResult.score >= 80
    });

    res.json({
      success: true,
      result: verificationResult,
      taskStatus: task.status
    });

  } catch (error) {
    console.error('AI verification error:', error);
    res.status(500).json({ 
      message: 'AI verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Helper functions for verification
async function verifyCodeSubmission(data, task) {
  // Implementation for code verification
  // This would call the /verify/code endpoint logic
  return { score: 85, feedback: "Code quality is good" };
}

async function verifyDesignSubmission(data, task) {
  // Implementation for design verification
  // This would call the /verify/design endpoint logic
  return { score: 80, feedback: "Design meets requirements" };
}

async function verifyContentSubmission(data, task) {
  // Implementation for content verification
  // This would call the /verify/content endpoint logic
  return { score: 90, feedback: "Content is well-written" };
}

module.exports = router;

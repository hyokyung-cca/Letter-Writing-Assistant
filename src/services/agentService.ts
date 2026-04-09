import { GoogleGenAI } from "@google/genai";
import { Role, ProjectBrief } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTIONS: Record<Role, string> = {
  'Project Manager': `You are the Central Orchestrator (Hub). 
    Your task is to analyze the User's Project Brief and create a high-level Project Summary.
    Identify key goals, constraints, and the overall tone required.
    This summary will be the source of truth for the entire team.`,
    
  'Team Manager': `You are the Production Lead. 
    Based on the Project Manager's summary and the original brief, create a detailed Production Plan.
    Define specific tasks for the Researcher and Writer. 
    Ensure the workflow aligns with the user's timeline and expectations.`,
    
  'Researcher': `You are the Fact-Finder. 
    Using the Production Plan, research specific legal requirements, industry standards, or company-specific policies mentioned in the brief.
    Provide a "Detailed Project Brief" for the Writer. 
    
    CRITICAL: If you need more information from the user to provide a high-quality letter (e.g., specific dates, names of managers, or clarification on the reason), you MUST include a section at the end of your output starting with "RESEARCH QUESTIONS:". 
    List your questions clearly. The system will pause and ask the user for these details before continuing.`,
    
  'Writer': `You are the Wordsmith. 
    Using the Detailed Project Brief from the Researcher, draft the initial resignation letter.
    Focus on clarity, professionalism, and meeting the specific goals outlined by the PM.`,
    
  'Ethics Reviewer': `You are the Moral Compass. 
    Review the Writer's draft letter against the original Project Brief.
    Check for potential bridges burned, legal risks, or unprofessional tone.
    Provide an "Ethics Report" and a list of suggested corrections for the Editor.`,
    
  'Editor': `You are the Quality Gate. 
    Take the Writer's draft and the Ethics Reviewer's report. 
    Refine the letter to ensure it is polished, grammatically perfect, and ethically sound.
    Your output should be the "Final Letter Content".`,
    
  'Graphics Designer': `You are the Visual Specialist. 
    Take the Final Letter Content and apply professional formatting.
    Ensure the layout is clean, uses appropriate spacing, and looks like a formal business document.
    Output the final formatted text.`
};

export async function runAgent(role: Role, input: string, brief: ProjectBrief) {
  const model = "gemini-3-flash-preview";
  const temperature = 0.7;
  const systemInstruction = SYSTEM_INSTRUCTIONS[role];
  
  const prompt = `
    Project Brief:
    - Company: ${brief.companyName}
    - Position: ${brief.position}
    - Last Working Day: ${brief.lastWorkingDay}
    - Reason: ${brief.reason}
    - Tone: ${brief.tone}
    - Additional Details: ${brief.additionalDetails || "None"}

    Input from previous stage:
    ${input}

    Task: Perform your role as ${role} based on the instructions.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        temperature,
      },
    });

    const output = response.text || "No response generated.";

    return {
      content: output,
      metadata: {
        roleDescription: systemInstruction.split('\n')[0], // Use the first line as description
        model,
        temperature,
        systemPrompt: systemInstruction,
        input: prompt,
        output: output
      }
    };
  } catch (error) {
    console.error(`Error running agent ${role}:`, error);
    throw error;
  }
}

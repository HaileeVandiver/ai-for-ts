**The project should be small enough to build in a day and useful enough to matter.**

---

## Step 1: Pick an idea

Some starting points to spark your own idea. Don't take these literally — they're prompts,
not constraints.

**Content & writing**
- Summarize and tag articles or bookmarks you paste in
- Turn rough notes into a formatted document
- Extract action items from meeting transcripts

**Code & dev tools**
- Explain a code diff in plain English
- Review a function for issues and suggest improvements
- Answer questions about a codebase or README

**Data extraction**
- Parse unstructured text (emails, tickets, forms) into typed records
- Classify and route incoming requests by topic or urgency
- Pull structured data from any free-text input

**Personal / domain-specific**
- A Q&A chatbot over a set of docs you care about
- A classifier for a domain you know well (recipes, expenses, anything)
- Something that automates a tedious text-to-structure task you do repeatedly

> 🧠 The best project is one where you already know what "good output" looks like.
> If you can describe the desired output precisely, you can evaluate whether the
> model is doing it right.

---

## Step 2: Write a project brief

Fill this in before you write a line of code. You'll paste it into your AI tools constantly.

```
## What I'm building
[One sentence: what this does and who it's for]

an app to keep track of your airline memberships and points as well as to help you book the best deals with those points

## Input
[What goes in? Paste, form, file, question, etc.]

you can input it in manually 
you can upload an excel spreadsheet 



## Output
[What comes out? Plain text, structured data, streaming response, etc.]
you tell it what points you have and which airports you are looking at and it tells you which airlines your points work with 
lets you know if points are expiring 
type in an airline and it returns how many points you have 

const RecommendationSchema = z.object({
  highestPriorityProgram: z.string(),
  reason: z.string(),
  nextActions: z.array(z.string()),
  expiringSoon: z.array(
    z.object({
      airline: z.string(),
      expirationDate: z.string(),
      points: z.number(),
    })
  ),
});


## Success looks like
[How will I know it's working? What's a good answer vs. a bad one?]
I will know it's working when it can type in an airline and tell me which points I have, what partner airlines there are for those airlines 

## What I'll skip today
[Explicitly name what's out of scope — auth, persistence, production UI, etc.]
```
connecting to any airline apis 
auth 
account creation 


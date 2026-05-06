from langchain.agents import AgentExecutor, create_react_agent
from langchain_openai import ChatOpenAI
from langchain.prompts import PromptTemplate

from .tools import ALL_TOOLS
from .prompts import SYSTEM_PROMPT


def build_agent() -> AgentExecutor:
    llm = ChatOpenAI(model="gpt-4.1", temperature=0)

    prompt = PromptTemplate.from_template(
        SYSTEM_PROMPT
        + "\n\n"
        + "Tools available:\n{tools}\n\nTool names: {tool_names}\n\n"
        + "Alert:\n{input}\n\n{agent_scratchpad}"
    )

    agent = create_react_agent(llm, ALL_TOOLS, prompt)
    return AgentExecutor(agent=agent, tools=ALL_TOOLS, max_iterations=10, verbose=True, handle_parsing_errors=True, return_intermediate_steps=True)


def run_agent(alert: dict) -> list[dict]:
    """
    Run the ReAct loop for an alert. Returns a list of trace steps:
    [{"type": "thought"|"action"|"observation", "content": str}, ...]
    """
    executor = build_agent()
    input_text = (
        f"alert_name={alert['alert_name']} service={alert['service']} "
        f"severity={alert['severity']} summary={alert.get('annotations', {}).get('summary', '')}"
    )

    result = executor.invoke({"input": input_text})

    trace: list[dict] = []
    for action, observation in result.get("intermediate_steps", []):
        log: str = action.log or ""
        thought = log.split("Action:")[0].replace("Thought:", "").strip()
        if thought:
            trace.append({"type": "thought", "content": thought})
        trace.append({"type": "action", "content": f"{action.tool}: {action.tool_input}"})
        trace.append({"type": "observation", "content": str(observation)})

    trace.append({"type": "thought", "content": result.get("output", "")})
    return trace

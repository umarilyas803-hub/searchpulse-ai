from langgraph.graph import StateGraph, END
from agents.nodes import (
    AgentState,
    recon_node,
    auditor_node,
    visibility_node,
    strategist_node,
    critic_node,
)


def should_continue(state: AgentState) -> str:
    if state.get("is_approved", False) or state.get("revision_count", 0) >= 2:
        return END
    return "strategist"


def build_audit_graph():
    workflow = StateGraph(AgentState)

    workflow.add_node("recon", recon_node)
    workflow.add_node("auditor", auditor_node)
    workflow.add_node("visibility", visibility_node)
    workflow.add_node("strategist", strategist_node)
    workflow.add_node("critic", critic_node)

    workflow.set_entry_point("recon")
    workflow.add_edge("recon", "auditor")
    workflow.add_edge("auditor", "visibility")
    workflow.add_edge("visibility", "strategist")
    workflow.add_edge("strategist", "critic")
    workflow.add_conditional_edges(
        "critic",
        should_continue,
        {
            "strategist": "strategist",
            END: END,
        },
    )

    return workflow.compile()


audit_graph = build_audit_graph()
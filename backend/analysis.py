"""
ResolveAI Incident Analysis Engine

Version: 1.0
Mode: Rule-based demonstration

Real AI integration will be introduced in the next phase.
"""


RECOMMENDATIONS = {

    "Workplace": (
        "Discuss the situation professionally, clarify "
        "responsibilities, and agree on practical next steps."
    ),

    "Academic": (
        "Review the expectations and communicate with "
        "your instructor or teammates to resolve misunderstandings."
    ),

    "Communication": (
        "Ask clarifying questions, listen actively, "
        "and confirm your understanding before responding."
    ),

    "Relationship": (
        "Express concerns respectfully, consider other "
        "perspectives, and maintain appropriate boundaries."
    ),

    "Personal": (
        "Evaluate available options and choose a response "
        "that supports your safety and long-term goals."
    ),

    "Technical": (
        "Reproduce the issue, review system logs, identify "
        "possible causes, and test solutions systematically."
    ),

    "Other": (
        "Gather relevant information, consider different "
        "perspectives, and evaluate possible solutions."
    )
}


PREVENTION_STRATEGIES = {

    "Workplace": (
        "Establish clear responsibilities and document "
        "important decisions and expectations."
    ),

    "Academic": (
        "Plan ahead, clarify academic expectations, "
        "and communicate difficulties early."
    ),

    "Communication": (
        "Confirm important information, avoid assumptions, "
        "and create opportunities for feedback."
    ),

    "Relationship": (
        "Communicate boundaries and expectations clearly. "
        "Address misunderstandings early when safe."
    ),

    "Personal": (
        "Identify recurring triggers and develop practical "
        "strategies for handling similar situations."
    ),

    "Technical": (
        "Document configuration changes, introduce preventive "
        "checks, and monitor for recurring failures."
    ),

    "Other": (
        "Document lessons learned and develop a practical "
        "plan to reduce the likelihood of recurrence."
    )
}


def generate_analysis(incident):
    """
    Receive a validated incident dictionary and
    return structured demonstration analysis.
    """

    title = incident["title"]
    category = incident["category"]
    severity = incident["severity"]

    situation = incident["whatHappened"]
    reaction = incident["reaction"]
    cause = incident["cause"]

    summary = (
        f'The incident "{title}" concerns the '
        f'{category.lower()} category and was rated '
        f'{severity.lower()} severity by the user.\n\n'
        f'Reported situation: {situation}'
    )

    response_assessment = (
        f'Reported response: {reaction}\n\n'
        'Consider whether this response achieved your '
        'intended outcome and what alternatives were available.'
    )

    root_cause = (
        f'{cause}\n\n'
        'This is the user-reported explanation and '
        'has not been independently verified.'
    )

    recommendation = RECOMMENDATIONS.get(
        category,
        RECOMMENDATIONS["Other"]
    )

    prevention = PREVENTION_STRATEGIES.get(
        category,
        PREVENTION_STRATEGIES["Other"]
    )

    return {
        "summary": summary,
        "reaction": response_assessment,
        "cause": root_cause,
        "recommendation": recommendation,
        "prevention": prevention
    }

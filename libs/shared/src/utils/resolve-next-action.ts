export function resolveNextAction(
  workflowStatusCode: string | null,
  currentStep: any | null,
  nextStep: any | null,
) {
  // COMPLETED
  if (workflowStatusCode === 'completed') {
    return {
      type: 'workflow completed',
      nextWorkflowCode: null,
      message: 'Workflow completed successfully',
    };
  }

  // FAILED
  if (workflowStatusCode === 'failed') {
    return {
      type: 'error',
      message: 'Workflow execution failed',
      retryable: true,
    };
  }

  // USER STEP
  if (currentStep?.stepType === 'USER') {
    return {
      type: 'wait for user',
      uiSrc: {
        stepCode: currentStep.stepCode,
        stepName: currentStep.stepName,
      },
      message: 'Waiting for user action',
    };
  }

  // DEFAULT → CONTINUE
  return {
    type: 'continue',
    nextStep: nextStep
    ? {
        id:nextStep.id,
        stepCode: nextStep.stepCode,
        stepName: nextStep.stepName,
        stepOrder: nextStep.stepOrder,
      }
    : null,
    message: 'Workflow in progress',
  };
}

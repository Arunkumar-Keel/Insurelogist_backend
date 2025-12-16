export function resolveNextAction(
  workflowStatusCode: string | null,
  currentStep: any | null,
  nextStep: any | null,
) {
  // COMPLETED
  if (workflowStatusCode === 'COMPLETED') {
    return {
      type: 'workflow completed',
      nextWorkflowCode: null,
      message: 'Workflow completed successfully',
    };
  }

  // FAILED
  if (workflowStatusCode === 'FAILED') {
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
    nextStep: nextStep?.stepCode ?? null,
    message: 'Workflow in progress',
  };
}

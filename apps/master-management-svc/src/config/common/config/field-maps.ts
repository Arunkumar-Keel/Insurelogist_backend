export const dropdownSelectMap: Record<string, Record<string, boolean>> = {
  generalBank: { id: true, name: true },       
  bankBranch: { id: true, branchName: true },   
  insurer: { id: true, companyName: true },    
  user: { id: true, username: true },         
};

export const allowedSortFieldsMap: Record<string, string[]> = {
  generalBank: ['name', 'code', 'createdAt', 'updatedAt'],
  bankBranch: ['branchName', 'ifsc', 'createdAt'],
  insurer: ['companyName', 'createdAt'],
  user: ['username', 'createdAt'],
  // add other entities here
};

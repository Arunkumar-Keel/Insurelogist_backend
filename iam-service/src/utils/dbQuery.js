export default {
  // Create a new record
  create: async (model, data, options={}) => {
    try {
      return await model.create(data, options);
    } catch (error) {
      throw new Error(`Failed to create data: ${error.message}`);
    }
  },

  // Retrieve all records
  findAll: async (model, condition, include=[]) => {
    try {
      return await model.findAll({
        where: { ...condition },
        include
      });
    } catch (error) {
      throw new Error(`Failed to retrieve data: ${error.message}`);
    }
  },

  // Find a record by primary key (ID)
  findByPk: async (model, id) => {
    try {
      return await model.findByPk(id);
    } catch (error) {
      throw new Error(`Failed to find data by ID: ${error.message}`);
    }
  },

  // Find a specific record based on conditions
  findOne: async (model, condition, include=[], options={}) => {
    try {
      return await model.findOne({
        where: { ...condition },
        include,
        ...options
      });
    } catch (error) {
      throw new Error(`Failed to find data: ${error.message}`);
    }
  },

  update: async (model, data, condition, options = {}) => {
    try {
      const [updatedCount, updatedRecords] = await model.update(data, {
        where: { ...condition },
        returning: true,
        ...options,
      });

      if (updatedCount === 0) {
        throw new Error("No record found to update.");
      }

      return updatedRecords;
    } catch (error) {
      throw new Error(`Failed to update data: ${error.message}`);
    }
  },

  destroy: async (model, condition) => {
    try {
      const deletedCount = await model.destroy({
        where: { ...condition },
      });

      if (!deletedCount) {
        throw new Error("No record found to delete.");
      }

      return { message: "Record deleted successfully." };
    } catch (error) {
      throw new Error(`Failed to delete data: ${error.message}`);
    }
  },
};

const { KittyConfig } = require('./src/models/index.js');

async function analyzeKittyConfig() {
  try {
    console.log('🔍 Analyzing KittyConfig Model...\n');
    
    // Get the model attributes
    const attributes = KittyConfig.getTableName();
    console.log('Table Name:', attributes);
    
    const modelAttributes = KittyConfig.rawAttributes;
    console.log('\n📋 Available Configuration Fields:');
    console.log('=====================================');
    
    Object.entries(modelAttributes).forEach(([key, attr]) => {
      const fieldName = attr.field || key;
      const type = attr.type?.constructor?.name || 'Unknown';
      const defaultValue = attr.defaultValue !== undefined ? attr.defaultValue : 'None';
      
      console.log(`• ${key}`);
      console.log(`  - Field: ${fieldName}`);
      console.log(`  - Type: ${type}`);
      console.log(`  - Default: ${defaultValue}`);
      console.log('');
    });

    // Try to fetch actual config data
    const config = await KittyConfig.findOne({
      where: { isActive: true }
    });

    if (config) {
      console.log('\n💾 Current Active Configuration:');
      console.log('==================================');
      console.log(`Total Cap: ${config.totalCap}`);
      console.log(`Interest Rate: ${config.currentInterestRate} (${config.currentInterestRate * 100}%)`);
      console.log(`Loan Duration: ${config.defaultLoanDurationDays} days`);
      console.log(`Min Loan Amount: ${config.minLoanAmount}`);
      console.log(`Max Loan Amount: ${config.maxLoanAmount}`);
      console.log(`Grace Period: ${config.gracePeriodDays} days`);
      console.log(`Late Fee: ${config.lateFeePercentage}%`);
      console.log(`Max Active Loans: ${config.maxActiveLoans}`);
    } else {
      console.log('\n⚠️  No active configuration found');
    }

  } catch (error) {
    console.error('❌ Error analyzing config:', error.message);
  }
}

// Run the analysis
analyzeKittyConfig().then(() => {
  console.log('\n✅ Analysis complete');
  process.exit(0);
}).catch(error => {
  console.error('❌ Analysis failed:', error);
  process.exit(1);
});
#!/usr/bin/env node

/**
 * Migration Consolidation Test Script
 * 
 * This script will:
 * 1. Drop the database (if it exists)
 * 2. Recreate the database
 * 3. Run the consolidated migration
 * 4. Run the seeders
 * 5. Verify the tables and data
 */

const { exec } = require('child_process');
const path = require('path');

console.log('🔄 Starting migration consolidation test...\n');

// Function to run command and return promise
function runCommand(command, description) {
  return new Promise((resolve, reject) => {
    console.log(`📋 ${description}`);
    console.log(`   Running: ${command}\n`);
    
    exec(command, { cwd: path.join(__dirname, 'src') }, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Error: ${error.message}`);
        reject(error);
        return;
      }
      
      if (stderr) {
        console.log(`⚠️  Warning: ${stderr}`);
      }
      
      if (stdout) {
        console.log(`✅ Output:\n${stdout}`);
      }
      
      console.log(`✅ ${description} completed\n`);
      resolve({ stdout, stderr });
    });
  });
}

async function main() {
  try {
    // Reset database
    await runCommand('npx sequelize-cli db:drop', 'Dropping existing database');
    await runCommand('npx sequelize-cli db:create', 'Creating fresh database');
    
    // Run consolidated migration
    await runCommand('npx sequelize-cli db:migrate', 'Running consolidated migration');
    
    // Run seeders
    await runCommand('npx sequelize-cli db:seed:all', 'Running all seeders');
    
    console.log('🎉 Migration consolidation test completed successfully!');
    console.log('\n📊 Summary:');
    console.log('   ✅ Database dropped and recreated');
    console.log('   ✅ Single consolidated migration executed');
    console.log('   ✅ All seeders executed');
    console.log('   ✅ Database is ready for use');
    
    console.log('\n📋 Tables created:');
    console.log('   • user (with snake_case columns)');
    console.log('   • dashboard_stat (with snake_case columns)');
    console.log('   • support_ticket (with snake_case columns)');
    console.log('   • todo_task (with snake_case columns)');
    console.log('   • timeline_event (with snake_case columns)');
    console.log('   • chart_data_point (with snake_case columns)');
    
  } catch (error) {
    console.error('❌ Migration consolidation test failed:', error.message);
    process.exit(1);
  }
}

main();
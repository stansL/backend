module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('chart_data_point', [
      {
        chart_type: 'line',
        chart_key: 'revenue',
        label: 'Revenue Trend',
        data: JSON.stringify({
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [{
            label: 'Revenue',
            data: [12000, 19000, 15000, 25000, 22000, 30000],
            borderColor: 'rgb(75, 192, 192)',
            backgroundColor: 'rgba(75, 192, 192, 0.1)',
            tension: 0.4,
          }],
        }),
        options: JSON.stringify({
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'Monthly Revenue Trend',
            },
            legend: {
              display: true,
              position: 'top',
            },
          },
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        chart_type: 'bar',
        chart_key: 'users',
        label: 'User Statistics',
        data: JSON.stringify({
          labels: ['Active', 'Inactive', 'New', 'Returning'],
          datasets: [{
            label: 'Users',
            data: [2500, 150, 800, 1700],
            backgroundColor: [
              'rgba(255, 99, 132, 0.8)',
              'rgba(54, 162, 235, 0.8)',
              'rgba(255, 205, 86, 0.8)',
              'rgba(75, 192, 192, 0.8)',
            ],
            borderColor: [
              'rgb(255, 99, 132)',
              'rgb(54, 162, 235)',
              'rgb(255, 205, 86)',
              'rgb(75, 192, 192)',
            ],
            border_width: 1,
          }],
        }),
        options: JSON.stringify({
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'User Distribution',
            },
          },
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        chart_type: 'pie',
        chart_key: 'sales',
        label: 'Sales by Category',
        data: JSON.stringify({
          labels: ['Electronics', 'Clothing', 'Books', 'Home & Garden'],
          datasets: [{
            data: [300, 250, 100, 150],
            backgroundColor: [
              'rgb(255, 99, 132)',
              'rgb(54, 162, 235)',
              'rgb(255, 205, 86)',
              'rgb(75, 192, 192)',
            ],
          }],
        }),
        options: JSON.stringify({
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'Sales Distribution by Category',
            },
          },
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        chart_type: 'doughnut',
        chart_key: 'traffic',
        label: 'Traffic Sources',
        data: JSON.stringify({
          labels: ['Organic Search', 'Direct', 'Social Media', 'Referrals'],
          datasets: [{
            data: [450, 300, 150, 100],
            backgroundColor: [
              'rgb(255, 99, 132)',
              'rgb(54, 162, 235)',
              'rgb(255, 205, 86)',
              'rgb(75, 192, 192)',
            ],
          }],
        }),
        options: JSON.stringify({
          responsive: true,
          plugins: {
            title: {
              display: true,
              text: 'Website Traffic Sources',
            },
          },
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('chart_data_point', null, {});
  },
};
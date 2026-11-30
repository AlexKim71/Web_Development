using Microsoft.EntityFrameworkCore;

namespace Lab03_CrispAndClean_MVC.Models;

public class DryCleaningContext : DbContext
{
    public DryCleaningContext(DbContextOptions<DryCleaningContext> options)
        : base(options)
    {
        Database.EnsureCreated();
    }

    public DbSet<CleaningServiceItem> CleaningServices => Set<CleaningServiceItem>();
    public DbSet<CleaningOrder> CleaningOrders => Set<CleaningOrder>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<CleaningServiceItem>().HasData(
            new CleaningServiceItem { Id = 1, Name = "Класичний костюм (піджак + штани)", Category = "Верхній та діловий одяг", TreatmentType = "Делікатна хімчистка", Price = 550 },
            new CleaningServiceItem { Id = 2, Name = "Зимовий пуховик / куртка", Category = "Верхній та діловий одяг", TreatmentType = "Аквачистка + сушка", Price = 680 },
            new CleaningServiceItem { Id = 3, Name = "Вечірня сукня з делікатних тканин", Category = "Сукні та блузи", TreatmentType = "Парова обробка та чистка", Price = 620 },
            new CleaningServiceItem { Id = 4, Name = "Комплект штор (за 1 кг)", Category = "Домашній текстиль", TreatmentType = "М'яке очищення", Price = 240 }
        );

        modelBuilder.Entity<CleaningOrder>().HasData(
            new CleaningOrder
            {
                OrderId = 1,
                CustomerName = "Олександр Гаврилов",
                Address = "м. Одеса, вул. Дерибасівська, 14",
                ContactPhone = "+380501234567",
                Quantity = 1,
                Status = "У роботі",
                CreatedAt = new DateTime(2026, 11, 25, 10, 30, 0),
                CleaningServiceItemId = 1
            },
            new CleaningOrder
            {
                OrderId = 2,
                CustomerName = "Марія Коваленко",
                Address = "м. Одеса, просп. Шевченка, 8",
                ContactPhone = "+380679876543",
                Quantity = 2,
                Status = "Готово до видачі",
                CreatedAt = new DateTime(2026, 11, 26, 14, 15, 0),
                CleaningServiceItemId = 2
            }
        );
    }
}

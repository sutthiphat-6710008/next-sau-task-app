"use client";

// 1. นำเข้าโมดูลที่จำเป็นสำหรับ Next.js
import Image from "next/image";
import task from "../../../assets/images/task.png"; // (ตรวจสอบ Path นี้ในโปรเจกต์ของคุณ)
import Link from "next/link";
import React, { useState, useEffect } from "react"; // เพิ่ม React
import { supabase } from "@/lib/supabaseClient"; // (ตรวจสอบ Path นี้ในโปรเจกต์ของคุณ)
import { useParams } from "next/navigation";

export default function Page() {
  // 2. ดึง id จาก URL
  const id = useParams().id;
  
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(""); // State นี้จะเก็บ URL รูปเก่า
  const [isCompleted, setCompleted] = useState(false);

  // 3. ดึงข้อมูลเดิมจาก Supabase
  useEffect(() => {
    if (!id) return; // ถ้ายังไม่มี id ก็ไม่ต้องทำอะไร

    async function fetchData() {
      const { data, error } = await supabase
        .from("task_tb")
        .select("*")
        .eq("id", id)
        .single();
      if (error) {
        alert("เกิดข้อผิดพลาดในการดึงข้อมูล กรุณาลองใหม่อีกครั้ง");
        console.log(error.message);
        return;
      }
      
      setTitle(data.title);
      setDetail(data.detail);
      setCompleted(data.is_completed);
      setImagePreview(data.image_url); // เก็บ URL รูปเก่าไว้
    }

    fetchData();
  }, [id]); // ทำงานใหม่เมื่อ id เปลี่ยน

  const handleSelectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file)); // สร้างพรีวิวสำหรับรูปใหม่
    }
  };

  // 4. ฟังก์ชันอัปโหลดและอัปเดต (ที่แก้ไขปัญหาแล้ว)
  const handleUploadAndUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    
    if (title.trim() == "" || detail.trim() == "") {
        alert("กรุณากรอกชื่องานและรายละเอียด");
        return;
    }

    // --- นี่คือจุดแก้ไขสำคัญ ---
    // 1. กำหนดให้ imageUrl เป็นรูปเก่า (ที่อยู่ใน imagePreview) ก่อน
    let imageUrl = imagePreview;

    // 2. ถ้ามีการเลือกไฟล์ใหม่ (imageFile ไม่ใช่ null) ให้อัปโหลด
    if (imageFile) {
      const newFileName = `${Date.now()}_${imageFile.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("task_bk") // ตรวจสอบว่า "task_bk" คือชื่อ Bucket ที่ถูกต้อง
        .upload(newFileName, imageFile);
        
      if (uploadError) {
        alert("เกิดข้อผิดพลาดในการอัปโหลดรูป");
        console.log(uploadError.message);
        return;
      } else {
        // 3. เอา URL ของรูปใหม่มาใช้
        const { data: urlData } = await supabase.storage
          .from("task_bk")
          .getPublicUrl(newFileName);

        imageUrl = urlData.publicUrl;
      }
    }
    // 4. ถ้าไม่มีการเลือกไฟล์ใหม่ imageUrl จะยังเป็นค่ารูปเก่า

    // 5. อัปเดตข้อมูลลง Supabase
    const { data, error } = await supabase
      .from("task_tb")
      .update({
        title: title,
        detail: detail,
        image_url: imageUrl, // ใช้ imageUrl ที่ถูกต้อง (ไม่ว่าจะเป็นเก่าหรือใหม่)
        is_completed: isCompleted,
        update_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      alert("เกิดข้อผิดพลาดในการบันทึกแก้ไขข้อมูล");
      console.log(error.message);
      return;
    }

    alert("บันทึกแก้ไขข้อมูลเรียบร้อยแล้ว");
    window.location.href = "/alltask"; // กลับไปหน้า alltask
  };

  return (
    <>
      <div className="flex flex-col items-center pb-30">
        {/* 6. ใช้ Image component ของ Next.js */}
        <Image className="mt-20" src={task} alt="Task" width={120} />

        <h1 className="mt-8 text-2xl font-bold text-blue-700">
          Manage Task App
        </h1>
        <h1 className="mt-2 text-lg text-blue-700">บริการจัดการงานที่ทำ</h1>

        <div className="w-3xl border border-gray-500 p-10 mx-auto rounded-xl mt-5">
          <h1 className="text-xl font-bold text-center">🖊️ แก้ไขงานเก่า</h1>

          <form onSubmit={handleUploadAndUpdate} className="w-full space-y-4">
             <div>
              <label>ชื่องาน</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                type="text"
                className="w-full border rounded-lg p-2"
                required
              />
            </div>
            <div>
              <label>รายละเอียด</label>
              <textarea
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                className="w-full border rounded-lg p-2"
                rows={5}
                required
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">อัปโหลดรูป</label>
              <input
                id="fileInput"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleSelectImage}
              />
              <label
                htmlFor="fileInput"
                className="inline-block bg-blue-500 text-white px-4 py-2
                          rounded cursor-pointer hover:bg-blue-600"
              >
                เลือกรูป
              </label>
              
              {/* 7. ใช้ Image component */}
              {imagePreview && (
                <Image
                  src={imagePreview}
                  alt="Image Preview"
                  width={150}
                  height={150}
                  className="mt-2"
                  onError={() => setImagePreview("https://placehold.co/150x150?text=Error")} // (ใส่ Fallback เผื่อรูป Error)
                />
              )}
            </div>
            <div>
              <label>สถานะ</label>
              <select
                className="w-full border rounded-lg p-2"
                value={isCompleted ? "1" : "0"}
                onChange={(e) => setCompleted(e.target.value === "1")}
              >
                <option value="0">❌ยังไม่เสร็จ</option>
                <option value="1">✅เสร็จแล้ว</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                className="w-full bg-blue-500 text-white px-4 py-2
                                rounded hover:bg-blue-600"
              >
                บันทึกการแก้ไข
              </button>
            </div>
          </form>

          {/* 8. ใช้ Link component */}
          <Link
            href="/alltask"
            className="text-blue-500 w-full text-center mt-5 block hover:text-blue-600"
          >
            กลับไปหน้าแสดงงานทั้งหมด
          </Link>
        </div>
      </div>
    </>
  );
}
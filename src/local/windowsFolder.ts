// Windows PowerShell's .NET Framework FolderBrowserDialog uses a tree without
// an address bar. Use the shell's file dialog in folder mode instead.
export const windowsFolder = `
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class FolderPicker {
    [ComImport, Guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7")]
    class FileOpenDialog {}

    // IFileDialog vtable through GetResult (including inherited IModalWindow).
    [ComImport, Guid("42F85136-DB7E-439C-85F1-E4075D135FC8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IFileDialog {
        [PreserveSig] int Show(IntPtr owner);
        void SetFileTypes(uint count, IntPtr filters);
        void SetFileTypeIndex(uint index);
        void GetFileTypeIndex(out uint index);
        void Advise(IntPtr events, out uint cookie);
        void Unadvise(uint cookie);
        void SetOptions(uint options);
        void GetOptions(out uint options);
        void SetDefaultFolder(IShellItem folder);
        void SetFolder(IShellItem folder);
        void GetFolder(out IShellItem folder);
        void GetCurrentSelection(out IShellItem item);
        void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string name);
        void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string name);
        void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string title);
        void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string label);
        void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string label);
        void GetResult(out IShellItem item);
    }

    [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItem {
        void BindToHandler(IntPtr context, ref Guid handler, ref Guid iid, out IntPtr value);
        void GetParent(out IShellItem parent);
        void GetDisplayName(uint format, [MarshalAs(UnmanagedType.LPWStr)] out string name);
    }

    public static string[] Choose() {
        var dialog = (IFileDialog)new FileOpenDialog();
        uint options;
        dialog.GetOptions(out options);
        const uint pickFolders = 0x20, forceFileSystem = 0x40, pathMustExist = 0x800,
            noDereferenceLinks = 0x100000, dontAddToRecent = 0x02000000;
        dialog.SetOptions(options | pickFolders | forceFileSystem | pathMustExist | noDereferenceLinks | dontAddToRecent);
        int result = dialog.Show(IntPtr.Zero);
        if (result == unchecked((int)0x800704C7)) return new string[0]; // ERROR_CANCELLED
        Marshal.ThrowExceptionForHR(result);
        IShellItem item;
        dialog.GetResult(out item);
        string path;
        item.GetDisplayName(0x80058000, out path); // SIGDN_FILESYSPATH
        if (String.IsNullOrEmpty(path)) throw new InvalidOperationException();
        return new[] { path };
    }
}
'@
ConvertTo-Json -Compress -InputObject @([FolderPicker]::Choose())`

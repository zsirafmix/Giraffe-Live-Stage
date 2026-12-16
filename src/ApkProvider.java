package hu.giraffeland.livestage.preview;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;
public final class ApkProvider extends ContentProvider {
 static final Uri URI=Uri.parse("content://hu.giraffeland.livestage.preview.updates/update.apk");
 static final String MIME="application/vnd.android.package-archive";
 static File file(Context c){return new File(c.getCacheDir(),"update.apk");}
 public boolean onCreate(){return true;}
 public String getType(Uri uri){return URI.equals(uri)?MIME:null;}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
   if(!URI.equals(uri)||!"r".equals(mode))throw new FileNotFoundException();
   return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri uri,String[] fields,String s,String[] args,String order){
   if(!URI.equals(uri))return null;
   if(fields==null)fields=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
   MatrixCursor cursor=new MatrixCursor(fields);MatrixCursor.RowBuilder row=cursor.newRow();
   for(String f:fields)row.add(OpenableColumns.SIZE.equals(f)?Long.valueOf(file(getContext()).length()):OpenableColumns.DISPLAY_NAME.equals(f)?"update.apk":null);
   return cursor;
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
